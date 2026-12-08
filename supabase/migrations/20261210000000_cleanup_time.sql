-- Cleanup time between bookings: after each booking the house stays held
-- for a while (bookingConfig.cleanupHours) to reset and take a break.
--
-- held_until is when the house is free again: the booking's end plus the
-- cleanup time. The no-overlap rule now uses starts_at → held_until, so two
-- bookings always have the cleanup time between them. Blocked times are still
-- checked against the booking itself, so cleanup may run into a blocked time.

alter table public.bookings add column held_until timestamptz;
update public.bookings set held_until = ends_at;
alter table public.bookings alter column held_until set not null;
alter table public.bookings add constraint bookings_held_until_check check (held_until >= ends_at);

alter table public.bookings drop constraint bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap exclude using gist (
  tstzrange(starts_at, held_until, '[)') with &&
) where (status in ('requested', 'pending', 'confirmed'));

-- Busy ranges now say what they are: a booking (start → held_until, cleanup
-- included) or a blocked time. Still times only, never who booked.
drop function public.busy_times(timestamptz, timestamptz);
create function public.busy_times(range_start timestamptz, range_end timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz, kind text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.starts_at, b.held_until, 'booking'
  from public.bookings b
  where b.starts_at < range_end
    and b.held_until > range_start
    and (
      b.status in ('requested', 'confirmed')
      or (b.status = 'pending' and b.hold_expires_at > now())
    )
  union all
  select t.starts_at, t.ends_at, 'blocked'
  from public.blocked_times t
  where t.starts_at < range_end
    and t.ends_at > range_start;
$$;

-- create_booking gains p_held_until (the booking's end plus cleanup time).
drop function public.create_booking(
  text, text, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
);
create function public.create_booking(
  p_package_slug text,
  p_package_name text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_held_until timestamptz,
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

  -- Lapsed checkout holds in the way are expired first; they block nothing
  -- anyway once hold_expires_at has passed.
  update public.bookings
  set status = 'expired'
  where status = 'pending'
    and hold_expires_at <= now()
    and tstzrange(starts_at, held_until, '[)') && tstzrange(p_starts_at, p_held_until, '[)');

  if exists (
    select 1 from public.blocked_times t
    where tstzrange(t.starts_at, t.ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    return null;
  end if;

  insert into public.bookings (
    package_slug, package_name, starts_at, ends_at, held_until, status,
    name, email, phone, shoot_type, group_size, notes,
    amount_cents, currency, hold_expires_at
  ) values (
    p_package_slug, p_package_name, p_starts_at, p_ends_at, p_held_until, p_status,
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
  text, text, timestamptz, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) from public, anon, authenticated;
grant execute on function public.busy_times(timestamptz, timestamptz) to service_role;
grant execute on function public.create_booking(
  text, text, timestamptz, timestamptz, timestamptz, text, text, text, text, text, text, integer, text, text, timestamptz
) to service_role;
