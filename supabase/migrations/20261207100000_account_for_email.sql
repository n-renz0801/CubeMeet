-- Lets the account-email Edge Function find out whether a CONFIRMED, non-deleted account uses an
-- email address, and which username it has. Returns the username, or null when there is no such
-- account. profiles has no email column and the Auth admin API has no lookup by email, so the
-- function asks the database.
--
-- Only service_role (the Edge Function) may run it. The app can never call it, so it cannot be used
-- to probe which emails have accounts.

create function public.account_for_email(p_email text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.username::text
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.email = lower(trim(p_email))
    and u.email_confirmed_at is not null
    and p.deleted_at is null
    and p.username is not null
  limit 1;
$$;

revoke execute on function public.account_for_email(text) from public, anon, authenticated;
grant execute on function public.account_for_email(text) to service_role;
