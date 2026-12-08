-- Booking requests: while renovations are underway, a booking starts as
-- 'requested' and waits for an admin to approve it (it becomes 'confirmed')
-- or decline it ('declined'). A request holds its time on the calendar so
-- nobody else can request it; declining frees it.

alter table public.bookings drop constraint bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('requested', 'pending', 'confirmed', 'declined', 'expired', 'cancelled'));

alter table public.bookings
  add column approved_at timestamptz,
  add column declined_at timestamptz;

-- Requests block the calendar too.
alter table public.bookings drop constraint bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap exclude using gist (
  tstzrange(starts_at, ends_at, '[)') with &&
) where (status in ('requested', 'pending', 'confirmed'));

create index bookings_requested_idx on public.bookings (created_at) where status = 'requested';

-- Admins can now approve and decline as well as cancel and mark paid.
grant update (status, approved_at, declined_at, paid_at, cancelled_at, refunded_at, admin_note)
  on public.bookings to authenticated;

drop policy "Admins can cancel bookings" on public.bookings;
create policy "Admins can manage bookings"
  on public.bookings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()) and status in ('confirmed', 'declined', 'cancelled'));

create or replace function public.busy_times(range_start timestamptz, range_end timestamptz)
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
    and (
      b.status in ('requested', 'confirmed')
      or (b.status = 'pending' and b.hold_expires_at > now())
    )
  union all
  select t.starts_at, t.ends_at
  from public.blocked_times t
  where t.starts_at < range_end
    and t.ends_at > range_start;
$$;

-- Same as before, but also accepts 'requested'.
create or replace function public.create_booking(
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
  if p_status not in ('requested', 'pending', 'confirmed') then
    raise exception 'A new booking must be requested, pending or confirmed, not %', p_status;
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

-- Replacing a function keeps its grants; restate them to be sure.
revoke execute on function public.busy_times(timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.create_booking(
  text, text, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) from public, anon, authenticated;
grant execute on function public.busy_times(timestamptz, timestamptz) to service_role;
grant execute on function public.create_booking(
  text, text, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) to service_role;
