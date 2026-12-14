-- Tighter database permissions, as a second lock behind row-level security.
--
-- Supabase gives every new table broad permissions by default and relies on
-- the policies to say no. This removes those, so a mistake in a policy can't
-- open anything up by itself:
--   visitors (anon)           no access to any table
--   signed-in (authenticated) only what the admin dashboard uses, and the
--                             policies still require them to be an admin
--   the website's server      full access, through the secret key
--
-- The signup and contact forms now save through the website's server, so
-- visitors no longer need to write to the database directly, which also
-- stops bots from skipping the forms' checks. Run this once the version of
-- the website that does so is live.

revoke all on
  public.admins, public.subscribers, public.contact_submissions, public.bookings, public.blocked_times
  from anon, authenticated;

grant select on public.admins to authenticated;
grant select on public.subscribers to authenticated;
grant select, delete on public.contact_submissions to authenticated;
grant update (read_at) on public.contact_submissions to authenticated;
grant select on public.bookings to authenticated;
grant update (status, approved_at, declined_at, paid_at, cancelled_at, refunded_at, admin_note)
  on public.bookings to authenticated;
grant select, insert, delete on public.blocked_times to authenticated;

grant select, insert, update, delete on
  public.admins, public.subscribers, public.contact_submissions, public.bookings, public.blocked_times
  to service_role;

drop policy if exists "Anyone can subscribe" on public.subscribers;
drop policy if exists "Anyone can send a message" on public.contact_submissions;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- Tables added later start closed too, and have to grant access themselves.
alter default privileges in schema public revoke all on tables from anon, authenticated;
