-- Bookings of the house, and times the admins have blocked off.
--
-- A booking holds the whole house for its time range. With online payment on,
-- a row starts as 'pending' (a hold while the customer pays in Stripe
-- Checkout) and becomes 'confirmed' once Stripe reports the payment; holds
-- that are never paid become 'expired'. With online payment off, the booking
-- is 'confirmed' straight away and paid_at stays empty until it's paid.
--
-- The exclusion constraint makes double-booking impossible: two
-- pending/confirmed rows can never overlap, however close together two
-- customers book.
--
-- The website writes these tables with the server-only secret key (Stripe's
-- webhook has no signed-in user), so visitors get no direct access at all.
-- Admins read them, and cancel or mark bookings paid, through their own
-- session.

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  package_slug text not null check (char_length(package_slug) between 1 and 100),
  package_name text not null check (char_length(package_name) between 1 and 200),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'expired', 'cancelled')),

  name text not null check (char_length(name) between 1 and 200),
  email text not null
    check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  phone text check (char_length(phone) <= 40),
  shoot_type text check (char_length(shoot_type) <= 100),
  group_size text check (char_length(group_size) <= 50),
  notes text check (char_length(notes) <= 5000),

  -- Price at the time of booking; empty if the package had no price yet.
  amount_cents integer check (amount_cents > 0),
  currency text not null default 'usd' check (char_length(currency) = 3),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,

  -- A pending hold stops blocking the calendar after this time.
  hold_expires_at timestamptz,
  paid_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  -- Admin-only notes, e.g. why a booking was cancelled.
  admin_note text check (char_length(admin_note) <= 2000),
  created_at timestamptz not null default now(),

  check (ends_at > starts_at),
  check (status <> 'pending' or hold_expires_at is not null),

  constraint bookings_no_overlap exclude using gist (
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);

create index bookings_starts_at_idx on public.bookings (starts_at);
create index bookings_status_starts_at_idx on public.bookings (status, starts_at);

create table public.blocked_times (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index blocked_times_range_idx on public.blocked_times using gist (
  tstzrange(starts_at, ends_at, '[)')
);

alter table public.bookings enable row level security;
alter table public.blocked_times enable row level security;

grant select on public.bookings to authenticated;
-- Admins can cancel, annotate and mark a booking paid (for payments taken
-- outside Stripe), never rewrite what the customer booked.
grant update (status, paid_at, cancelled_at, refunded_at, admin_note) on public.bookings to authenticated;
grant select, insert, delete on public.blocked_times to authenticated;

create policy "Admins can read bookings"
  on public.bookings for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can cancel bookings"
  on public.bookings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()) and status in ('confirmed', 'cancelled'));

create policy "Admins can read blocked times"
  on public.blocked_times for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can block time"
  on public.blocked_times for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can unblock time"
  on public.blocked_times for delete
  to authenticated
  using ((select public.is_admin()));

-- Busy ranges between two instants: paid bookings, unexpired holds and blocked
-- times. Returns times only, never who booked. Called by the website's server.
create function public.busy_times(range_start timestamptz, range_end timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.starts_at, b.ends_at
  from public.bookings b
  where b.starts_at < range_end
    and b.ends_at > range_start
    and (b.status = 'confirmed' or (b.status = 'pending' and b.hold_expires_at > now()))
  union all
  select t.starts_at, t.ends_at
  from public.blocked_times t
  where t.starts_at < range_end
    and t.ends_at > range_start;
$$;

-- Places a booking for a time range, or returns null if anything is in the
-- way. 'pending' is a hold while the customer pays; 'confirmed' books it
-- outright (used while online payment is off). Lapsed holds that overlap are
-- expired first so they don't block (they block nothing anyway once
-- hold_expires_at has passed).
create function public.create_booking(
  p_package_slug text,
  p_package_name text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_name text,
  p_email text,
  p_phone text,
  p_shoot_type text,
  p_group_size text,
  p_notes text,
  p_amount_cents integer,
  p_currency text,
  p_status text,
  p_hold_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if p_status not in ('pending', 'confirmed') then
    raise exception 'A new booking must be pending or confirmed, not %', p_status;
  end if;

  update public.bookings
  set status = 'expired'
  where status = 'pending'
    and hold_expires_at <= now()
    and tstzrange(starts_at, ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)');

  if exists (
    select 1 from public.blocked_times t
    where tstzrange(t.starts_at, t.ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    return null;
  end if;

  insert into public.bookings (
    package_slug, package_name, starts_at, ends_at, status,
    name, email, phone, shoot_type, group_size, notes,
    amount_cents, currency, hold_expires_at
  ) values (
    p_package_slug, p_package_name, p_starts_at, p_ends_at, p_status,
    p_name, p_email, p_phone, p_shoot_type, p_group_size, p_notes,
    p_amount_cents, p_currency, p_hold_expires_at
  )
  returning id into new_id;

  return new_id;
exception
  when exclusion_violation then
    return null;
end;
$$;

-- Only the website's server (secret key) may call these.
revoke execute on function public.busy_times(timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.create_booking(
  text, text, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) from public, anon, authenticated;
grant execute on function public.busy_times(timestamptz, timestamptz) to service_role;
grant execute on function public.create_booking(
  text, text, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) to service_role;
