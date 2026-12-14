-- The shop, managed from the admin dashboard (/admin/products).
--
-- A product always has at least one variant, which is the thing a customer
-- buys: it carries the price and the stock. A product without options has a
-- single variant with no option values; one with options (Size, Color, ...)
-- has a variant for each combination.
--
-- Like bookings, visitors get no direct access to any of this: the website's
-- server reads the active products with the secret key, and leaves out drafts,
-- SKUs and stock counts. Admins read and write through their own session.

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  -- Used in links (/shop?category=prints), so renaming keeps it.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 1 and 60),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  -- The web address: /shop/<slug>.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  name text not null check (char_length(name) between 1 and 200),
  -- Only 'active' products show on the website.
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  category_id uuid references public.product_categories (id) on delete set null,
  tagline text not null default '' check (char_length(tagline) <= 200),
  -- Paragraphs are separated by a blank line.
  description text not null default '' check (char_length(description) <= 10000),
  -- Bullet points under "The details".
  details text[] not null default '{}',
  badge text check (char_length(badge) between 1 and 20),
  -- [{"name": "Size", "values": ["S", "M"]}], in the order shown.
  options jsonb not null default '[]' check (jsonb_typeof(options) = 'array'),
  -- Order in the shop, lowest first.
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_category_idx on public.products (category_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- One value per option, in the same order as products.options.
  option_values text[] not null default '{}',
  -- Empty means "Price soon".
  price_cents integer check (price_cents > 0),
  -- The old price, shown crossed out when the variant is on sale.
  compare_at_cents integer check (compare_at_cents > 0),
  sku text check (char_length(sku) between 1 and 60),
  -- Empty means stock isn't tracked; 0 is sold out.
  stock integer check (stock >= 0),
  position integer not null default 0,
  check (compare_at_cents is null or (price_cents is not null and compare_at_cents > price_cents)),
  unique (product_id, option_values) deferrable initially deferred
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- File name in the product-images storage bucket.
  path text not null check (path ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'),
  -- Describes the photo for screen readers and search engines.
  alt text not null default '' check (char_length(alt) <= 300),
  position integer not null default 0
);

create index product_images_product_idx on public.product_images (product_id);
create index product_images_path_idx on public.product_images (path);

-- Wording on the shop page. Always exactly one row.
create table public.shop_settings (
  id boolean primary key default true check (id),
  heading text not null check (char_length(heading) between 1 and 80),
  heading_accent text not null default '' check (char_length(heading_accent) <= 80),
  intro text not null default '' check (char_length(intro) <= 600),
  shipping_returns text not null default '' check (char_length(shipping_returns) <= 5000),
  updated_at timestamptz not null default now()
);

alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.shop_settings enable row level security;

revoke all on
  public.product_categories, public.products, public.product_variants, public.product_images, public.shop_settings
  from anon, authenticated;
grant select, insert, update, delete on
  public.product_categories, public.products, public.product_variants, public.product_images
  to authenticated;
grant select, update on public.shop_settings to authenticated;
grant select on
  public.product_categories, public.products, public.product_variants, public.product_images, public.shop_settings
  to service_role;

create policy "Admins manage categories" on public.product_categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage products" on public.products for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage variants" on public.product_variants for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage product images" on public.product_images for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage shop settings" on public.shop_settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Saves a product with its variants and photos in one go, so a failure
-- halfway never leaves a half-saved product. Runs as the signed-in user, so
-- the policies above still apply.
--
-- p_id is null for a new product. p_expected_updated_at is the updated_at the
-- admin started editing from: if someone else has saved since, this raises
-- SHP01 instead of overwriting their work. Variants keep their ids when they
-- are sent back with them.
create function public.save_product(p_id uuid, p_product jsonb, p_expected_updated_at timestamptz)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_id uuid := p_id;
  current_updated_at timestamptz;
  kept_ids uuid[];
begin
  if not public.is_admin() then
    raise exception 'Only admins can save products' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.products (
      slug, name, status, category_id, tagline, description, details, badge, options, position
    ) values (
      p_product ->> 'slug',
      p_product ->> 'name',
      p_product ->> 'status',
      (p_product ->> 'category_id')::uuid,
      p_product ->> 'tagline',
      p_product ->> 'description',
      array(select jsonb_array_elements_text(p_product -> 'details')),
      p_product ->> 'badge',
      p_product -> 'options',
      -- New products go to the front of the shop.
      (select coalesce(min(p.position), 1) - 1 from public.products p)
    )
    returning id into saved_id;
  else
    select p.updated_at into current_updated_at from public.products p where p.id = p_id for update;
    if not found then
      raise exception 'Product not found' using errcode = 'SHP02';
    end if;
    if p_expected_updated_at is distinct from current_updated_at then
      raise exception 'Product was changed by someone else' using errcode = 'SHP01';
    end if;

    update public.products set
      slug = p_product ->> 'slug',
      name = p_product ->> 'name',
      status = p_product ->> 'status',
      category_id = (p_product ->> 'category_id')::uuid,
      tagline = p_product ->> 'tagline',
      description = p_product ->> 'description',
      details = array(select jsonb_array_elements_text(p_product -> 'details')),
      badge = p_product ->> 'badge',
      options = p_product -> 'options',
      updated_at = clock_timestamp()
    where id = p_id;
  end if;

  -- Ids only count if they already belong to this product.
  select coalesce(array_agg(v.id), '{}') into kept_ids
  from public.product_variants v
  join jsonb_array_elements(p_product -> 'variants') item on (item ->> 'id')::uuid = v.id
  where v.product_id = saved_id;

  delete from public.product_variants where product_id = saved_id and id <> all (kept_ids);

  update public.product_variants v set
    option_values = array(select jsonb_array_elements_text(item.value -> 'option_values')),
    price_cents = (item.value ->> 'price_cents')::integer,
    compare_at_cents = (item.value ->> 'compare_at_cents')::integer,
    sku = item.value ->> 'sku',
    stock = (item.value ->> 'stock')::integer,
    position = item.ordinality
  from jsonb_array_elements(p_product -> 'variants') with ordinality item
  where v.id = (item.value ->> 'id')::uuid and v.product_id = saved_id;

  insert into public.product_variants (
    product_id, option_values, price_cents, compare_at_cents, sku, stock, position
  )
  select
    saved_id,
    array(select jsonb_array_elements_text(item.value -> 'option_values')),
    (item.value ->> 'price_cents')::integer,
    (item.value ->> 'compare_at_cents')::integer,
    item.value ->> 'sku',
    (item.value ->> 'stock')::integer,
    item.ordinality
  from jsonb_array_elements(p_product -> 'variants') with ordinality item
  where (item.value ->> 'id') is null or (item.value ->> 'id')::uuid <> all (kept_ids);

  delete from public.product_images where product_id = saved_id;
  insert into public.product_images (product_id, path, alt, position)
  select saved_id, item.value ->> 'path', item.value ->> 'alt', item.ordinality
  from jsonb_array_elements(p_product -> 'images') with ordinality item;

  return saved_id;
end;
$$;

-- Puts products (or categories) in the order their ids are given.
create function public.reorder_products(p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.products p set position = item.ordinality
  from unnest(p_ids) with ordinality item (id, ordinality)
  where p.id = item.id;
$$;

create function public.reorder_product_categories(p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.product_categories c set position = item.ordinality
  from unnest(p_ids) with ordinality item (id, ordinality)
  where c.id = item.id;
$$;

revoke execute on function public.save_product(uuid, jsonb, timestamptz) from public, anon;
revoke execute on function public.reorder_products(uuid[]) from public, anon;
revoke execute on function public.reorder_product_categories(uuid[]) from public, anon;
grant execute on function public.save_product(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.reorder_products(uuid[]) to authenticated;
grant execute on function public.reorder_product_categories(uuid[]) to authenticated;

-- Product photos. Anyone can view them (they're on the website); only admins
-- can add or remove them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can see product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Admins can upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Admins can delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- Starting content: the placeholder products the shop was designed with, so
-- the page looks the same until they're edited or deleted in the dashboard.
insert into public.shop_settings (heading, heading_accent, intro, shipping_returns) values (
  'Take a little cheek',
  'home with you.',
  'Calendars, prints and merch from the house. The shop is still getting dressed: online checkout opens soon.',
  'Shipping rates and our returns policy will be here when the shop opens.'
);

insert into public.product_categories (slug, name, position) values
  ('calendars', 'Calendars', 1),
  ('apparel', 'Apparel', 2),
  ('prints', 'Prints', 3),
  ('accessories', 'Accessories', 4);

with seed (position, slug, name, category, cents, stock, badge, sizes, tagline, description, details) as (
  values
    (1, '2027-house-of-butts-calendar', 'The 2027 House of Butts Calendar', 'calendars', 3500, null::integer, 'New', '{}'::text[],
      'Twelve months of cheek.',
      E'A full year of the house at its most deranged: the opium bed, the tiki bar, the pink Frigidaire and the people brave enough to pose with them.\n\nHang it in the office. Watch the meetings get shorter.',
      array['11 × 17 in, wall-hanging', 'Heavyweight matte paper', 'Printed in the USA', 'Ships flat in a rigid mailer']),
    (2, 'renovation-calendar', 'The Renovation Calendar', 'calendars', 3000, null, 'Limited', '{}',
      'Mid-reno chaos, month by month.',
      E'Shot while the walls were still coming down. Drop cloths, ladders and absolutely no shame.\n\nA limited run to celebrate the house before it''s finished.',
      array['11 × 17 in, wall-hanging', 'Limited run', 'Printed in the USA']),
    (3, 'desk-calendar', 'The Pocket Cheek Desk Calendar', 'calendars', 2000, null, null, '{}',
      'A little cheek for your desk.',
      'All twelve months on an easel stand, sized for the corner of your desk and the edge of HR''s patience.',
      array['5 × 7 in easel stand', 'Spiral bound', 'Printed in the USA']),
    (4, 'house-of-butts-crewneck', 'House of Butts Crewneck', 'apparel', 5500, null, 'Bestseller', array['S', 'M', 'L', 'XL', 'XXL'],
      'The lettering, embroidered.',
      'A heavyweight crewneck with the House of Butts lettering embroidered across the chest. Cosy enough for the opium bed.',
      array['Heavyweight cotton fleece', 'Embroidered lettering', 'Unisex fit', 'Machine wash cold']),
    (5, 'brain-brothel-tee', 'Brain Brothel Tee', 'apparel', 3500, null, null, array['S', 'M', 'L', 'XL', 'XXL'],
      'For the thinkers and the drinkers.',
      'A soft, boxy tee for card-carrying members of the Brain Brothel.',
      array['100% cotton', 'Screen printed', 'Boxy unisex fit']),
    (6, 'opium-bed-art-print', 'Opium Bed Art Print', 'prints', 4000, null, null, array['8 × 10 in', '11 × 14 in', '18 × 24 in'],
      'The bed, for your wall.',
      'A giclée print of the only opium bed in the US you can shoot on. Every carved dragon, every tassel.',
      array['Archival giclée print', 'Unframed, ships rolled', 'Signed on the back']),
    (7, 'tiki-bar-print', 'Shipwrecked Tiki Bar Print', 'prints', 4000, null, null, array['8 × 10 in', '11 × 14 in', '18 × 24 in'],
      'Pink Frigidaire not included.',
      'The Shipwrecked Tiki Bar & Garden in all its glory, printed to hang anywhere that needs a cocktail.',
      array['Archival giclée print', 'Unframed, ships rolled']),
    (8, 'heart-tote', 'Heart Logo Tote', 'accessories', 2500, null, null, '{}',
      'Carry your cheek with pride.',
      'A sturdy canvas tote with the House of Butts heart. Fits a calendar, a bottle and a change of look.',
      array['Heavy cotton canvas', '15 × 16 in with gusset', 'Screen printed']),
    (9, 'enamel-pin', 'Cheeky Enamel Pin', 'accessories', 1200, null, null, '{}',
      'Small, gold, and a little rude.',
      'A hard enamel pin of the heart logo in gold. Pin it to your crewneck and start conversations.',
      array['1.25 in hard enamel', 'Gold plating', 'Double rubber clutch']),
    (10, 'tiki-coasters', 'Tiki Bar Coaster Set', 'accessories', 1800, 0, null, '{}',
      'Four coasters from the Shipwrecked Tiki Bar.',
      'Set of four cork-backed coasters with art from around the tiki bar.',
      array['Set of 4', 'Cork backed', '4 in square'])
),
added as (
  insert into public.products (slug, name, status, category_id, tagline, description, details, badge, options, position)
  select
    s.slug, s.name, 'active', c.id, s.tagline, s.description, s.details, s.badge,
    case when cardinality(s.sizes) = 0 then '[]'::jsonb
      else jsonb_build_array(jsonb_build_object('name', 'Size', 'values', to_jsonb(s.sizes))) end,
    s.position
  from seed s join public.product_categories c on c.slug = s.category
  returning id, slug
)
insert into public.product_variants (product_id, option_values, price_cents, stock, position)
select a.id, case when size.value is null then '{}'::text[] else array[size.value] end, s.cents, s.stock, coalesce(size.ordinality, 1)
from added a
join seed s on s.slug = a.slug
left join lateral unnest(s.sizes) with ordinality size (value, ordinality) on true;
