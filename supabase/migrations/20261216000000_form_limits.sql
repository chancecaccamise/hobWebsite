-- Spam protection: how often one visitor can send each form.
--
-- The website's server calls allow_form() before saving a booking request, a
-- message or a newsletter signup. Visitors are told apart by a scrambled
-- version of their internet address, which can't be turned back into the
-- address, and is deleted after a day.

create table public.form_attempts (
  id bigint generated always as identity primary key,
  key text not null check (char_length(key) <= 100),
  created_at timestamptz not null default now()
);

create index form_attempts_key_idx on public.form_attempts (key, created_at);
create index form_attempts_created_at_idx on public.form_attempts (created_at);

alter table public.form_attempts enable row level security;
revoke all on public.form_attempts from anon, authenticated;

-- Counts this attempt and returns true, or returns false if there have been
-- p_max already in the last p_window_seconds (a day at most).
create function public.allow_form(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time per visitor, so a burst can't slip past the count.
  perform pg_advisory_xact_lock(hashtextextended(p_key, 0));

  delete from public.form_attempts where created_at < now() - interval '1 day';

  if (
    select count(*) from public.form_attempts
    where key = p_key and created_at > now() - make_interval(secs => p_window_seconds)
  ) >= p_max then
    return false;
  end if;

  insert into public.form_attempts (key) values (p_key);
  return true;
end;
$$;

-- Only the website's server (secret key) may call it.
revoke execute on function public.allow_form(text, integer, integer) from public, anon, authenticated;
grant execute on function public.allow_form(text, integer, integer) to service_role;
