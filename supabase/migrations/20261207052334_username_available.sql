-- Sign-up screen helper: tells a signed-out visitor whether a username can still be
-- registered. It answers for ONE candidate at a time and never lists usernames.
-- Returns false for a wrong format, a taken name, and null. A deleted account has no
-- username, so its old name counts as free again.
-- security definer because anon and authenticated cannot read the whole profiles table.

create function public.username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    lower(btrim(candidate)) ~ '^[a-z0-9_]{3,20}$'
    and not exists (
      select 1 from public.profiles p where p.username = lower(btrim(candidate))
    ),
    false
  );
$$;

revoke execute on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to anon, authenticated;