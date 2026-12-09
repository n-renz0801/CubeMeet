-- The Communities list is ordered by name only (A to Z), not by member count.
-- Owner decision, 9 Dec 2026. Same signature and result columns as the version
-- in 20261208160000_list_communities_avatars.sql; only the final ORDER BY changes.
-- create or replace keeps the existing grants.

create or replace function public.list_communities(p_search text default null)
returns table (
  id uuid,
  name text,
  membership_type text,
  member_count bigint,
  first_members text[],
  first_member_avatars text[]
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
  select q.id, q.name, q.membership_type, q.member_count, q.first_members, q.first_member_avatars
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
    coalesce(fm.names, array[]::text[]) as first_members,
    coalesce(fm.avatars, array[]::text[]) as first_member_avatars
  from public.communities c
  left join lateral (
    select
      array_agg(f.display_name::text order by f.is_owner desc, f.created_at, f.user_id) as names,
      array_agg(f.avatar_path::text order by f.is_owner desc, f.created_at, f.user_id) as avatars
    from (
      select
        p.display_name,
        p.avatar_path,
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
  ) fm on true
  where v_pattern is null or c.name ilike v_pattern
  ) q
  order by lower(q.name), q.id;
end;
$$;

revoke execute on function public.list_communities(text) from public, anon;
grant execute on function public.list_communities(text) to authenticated;
