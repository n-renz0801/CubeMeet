-- Phase 6 slice 6b: the Participants list of a Cubemeet (screen behind /cubemeet-participants).
-- A plain table read cannot sort the participant rows by the joined profile name, so the list is a
-- function.
--
-- Runs with the CALLER's rights (security invoker): the select policy on cubemeet_participants
-- already requires that the caller can read the Cubemeet, so a draft or a Cubemeet the caller
-- cannot see returns no rows. A deleted account is left out (profile deleted_at is set).
--
-- Order: display name (case-insensitive), then name, then profile id, so paging with an offset is
-- stable.
-- Search: display name or username, case-insensitive, contains-text. The text is trimmed, cut to
-- 100 characters and its LIKE wildcards are escaped, so a search for 50% finds "50%", not everyone.
-- Paging: p_limit is clamped to 1 to 50, p_offset to 0 or more. The client asks for one row more
-- than it shows to know whether another page exists.
-- role: 'creator', 'organizer' or 'participant' (the creator wins when both apply).
-- total_count: everyone listed for the Cubemeet, NOT narrowed by the search or the paging, for the
-- "Participants (n)" title.

create function public.list_cubemeet_participants(
  p_cubemeet_id uuid,
  p_search text default null,
  p_limit integer default 21,
  p_offset integer default 0
)
returns table (
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text,
  registered_at timestamptz,
  role text,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    pr.id,
    pr.display_name::text,
    pr.username::text,
    pr.avatar_path::text,
    p.registered_at,
    case
      when c.creator_id = p.profile_id then 'creator'
      when exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = p.cubemeet_id and o.profile_id = p.profile_id
      ) then 'organizer'
      else 'participant'
    end,
    (
      select count(*)
      from public.cubemeet_participants p2
      join public.profiles pr2 on pr2.id = p2.profile_id
      where p2.cubemeet_id = p_cubemeet_id and pr2.deleted_at is null
    )
  from public.cubemeet_participants p
  join public.profiles pr on pr.id = p.profile_id
  join public.cubemeets c on c.id = p.cubemeet_id
  where p.cubemeet_id = p_cubemeet_id
    and pr.deleted_at is null
    and (
      nullif(btrim(p_search), '') is null
      or pr.display_name ilike
        '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        escape '\'
      or pr.username ilike
        '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        escape '\'
    )
  order by lower(pr.display_name), pr.display_name, pr.id
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0)
$$;

revoke execute on function public.list_cubemeet_participants(uuid, text, integer, integer)
  from public, anon;
grant execute on function public.list_cubemeet_participants(uuid, text, integer, integer)
  to authenticated;
