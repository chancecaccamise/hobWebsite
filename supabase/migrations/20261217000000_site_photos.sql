-- Photos on the website that admins have changed from the dashboard
-- (/admin/photos).
--
-- The website's original photos are part of its code. A spot (the main photo
-- on the home page, the carousel, a banner, ...) only has a row here once an
-- admin changes it, and deleting the row brings the originals back. The spots
-- themselves are listed in src/config/photo-spots.ts.
--
-- Like the shop, visitors get no direct access: the website's server reads
-- this with the secret key. Admins read and write through their own session.

create table public.site_photos (
  spot text primary key check (spot ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(spot) <= 60),
  -- In the order they're shown. Each is
  --   { "photo": file name in the site-photos bucket, or "original:<name>",
  --     "width", "height", "alt", "focus": [x, y] in percent, or null }
  photos jsonb not null check (
    jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 50 and pg_column_size(photos) <= 60000
  ),
  updated_at timestamptz not null default now()
);

alter table public.site_photos enable row level security;

revoke all on public.site_photos from anon, authenticated;
grant select, insert, update, delete on public.site_photos to authenticated;
grant select on public.site_photos to service_role;

create policy "Admins manage site photos" on public.site_photos for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- The uploaded files. Anyone can view them (they're on the website); only
-- admins can add or remove them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-photos', 'site-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can see site photos" on storage.objects for select to authenticated
  using (bucket_id = 'site-photos' and (select public.is_admin()));
create policy "Admins can upload site photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-photos' and (select public.is_admin()));
create policy "Admins can delete site photos" on storage.objects for delete to authenticated
  using (bucket_id = 'site-photos' and (select public.is_admin()));
