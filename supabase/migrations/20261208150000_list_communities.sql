-- Phase 3 (slice 3c): the data for the Communities list screen.
-- One call returns every community with its member count and the display names of its first two
-- members, so the app needs no embedded selects. No new table and no new write path.
-- Decisions: docs/DECISIONS_AND_OPEN_ITEMS.md, "Phase 3 screens design, finished".
--
-- Why security definer: it reads display names from profiles on behalf of the caller. It returns
-- only what any logged-in user can already see (the member list is open to logged-in users), it
-- needs a signed-in caller, and the search text is never run as SQL.
--
-- Rules:
-- - member_count counts only rows with status 'member' (the owner has one), never pending requests.
-- - first_members: at most two display names. The owner comes first, then the earliest joiners
--   (ties broken by user id so the result is stable). Deleted accounts are skipped.
-- - p_search matches the community NAME only, ignoring case, anywhere in the name. The characters
--   % and _ and the backslash are matched literally (an underscore is allowed in names).
--   A null or blank search returns everything.
-- - Order: most members first, then name.

create function public.list_communities(p_search text default null)
returns table (
  id uuid,
  name text,
  membership_type text,
  member_count bigint,
  first_members text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_search text := btrim(coalesce(p_search, ''));
  v_pattern text;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  if v_search <> '' then
    v_pattern := '%'
      || replace(replace(replace(v_search, '\', '\\'), '%', '\%'), '_', '\_')
      || '%';
  end if;

  return query
  select q.id, q.name, q.membership_type, q.member_count, q.first_members
  from (
  select
    c.id,
    c.name,
    c.membership_type,
    (
      select count(*)
      from public.community_members cm
      where cm.community_id = c.id and cm.status = 'member'
    ) as member_count,
    coalesce(
      (
        select array_agg(f.display_name::text order by f.is_owner desc, f.created_at, f.user_id)
        from (
          select
            p.display_name,
            m.created_at,
            m.user_id,
            (m.user_id = c.owner_id) as is_owner
          from public.community_members m
          join public.profiles p on p.id = m.user_id
          where m.community_id = c.id
            and m.status = 'member'
            and p.deleted_at is null
          order by (m.user_id = c.owner_id) desc, m.created_at, m.user_id
          limit 2
        ) f
      ),
      array[]::text[]
    ) as first_members
  from public.communities c
  where v_pattern is null or c.name ilike v_pattern
  ) q
  order by q.member_count desc, lower(q.name), q.id;
end;
$$;

revoke execute on function public.list_communities(text) from public, anon;
grant execute on function public.list_communities(text) to authenticated;
