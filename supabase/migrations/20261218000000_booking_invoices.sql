-- Invoices for approved bookings.
--
-- Approving a request now emails the customer a Stripe invoice and makes the
-- booking 'approved': the time is theirs until payment_due_at. Paying the
-- invoice makes it 'confirmed'. If it isn't paid in time, the website cancels
-- the invoice in Stripe and then makes the booking 'expired', in that order,
-- so nobody can pay for a time that has gone to someone else.
--
-- Run this BEFORE the version of the website that sends invoices goes live.
-- The version before it keeps working with this in place.

alter table public.bookings drop constraint bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('requested', 'approved', 'pending', 'confirmed', 'declined', 'expired', 'cancelled'));

alter table public.bookings
  -- The latest invoice; sending a new one replaces it.
  add column stripe_invoice_id text unique,
  add column invoice_number text,
  -- Stripe's page where the customer views and pays it.
  add column invoice_url text,
  add column invoice_sent_at timestamptz,
  add column payment_due_at timestamptz,
  add constraint bookings_approved_check
    check (status <> 'approved' or (stripe_invoice_id is not null and payment_due_at is not null));

-- Approved bookings hold their time too.
alter table public.bookings drop constraint bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap exclude using gist (
  tstzrange(starts_at, held_until, '[)') with &&
) where (status in ('requested', 'approved', 'pending', 'confirmed'));

create index bookings_payment_due_idx on public.bookings (payment_due_at) where status = 'approved';

-- Admins set the amount when they approve, and record the invoice.
grant update (amount_cents, stripe_invoice_id, invoice_number, invoice_url, invoice_sent_at, payment_due_at)
  on public.bookings to authenticated;

drop policy "Admins can manage bookings" on public.bookings;
create policy "Admins can manage bookings"
  on public.bookings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()) and status in ('approved', 'confirmed', 'declined', 'cancelled'));

-- Same as before, plus approved bookings whose payment isn't overdue. An
-- overdue one shows as free, and the website releases it before someone else
-- can book the time.
create or replace function public.busy_times(range_start timestamptz, range_end timestamptz)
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
      or (b.status = 'approved' and b.payment_due_at > now())
      or (b.status = 'pending' and b.hold_expires_at > now())
    )
  union all
  select t.starts_at, t.ends_at, 'blocked'
  from public.blocked_times t
  where t.starts_at < range_end
    and t.ends_at > range_start;
$$;

revoke execute on function public.busy_times(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.busy_times(timestamptz, timestamptz) to service_role;
