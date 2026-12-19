-- Discover Cubemeets (Phase 5, screen 20).
-- One read-only list function. It runs with the CALLER's rights (security invoker), so the existing
-- select policy on public.cubemeets still decides what is visible, and drafts are filtered out
-- here as well, so a creator's own drafts never appear in Discover.
--
-- Order: Ongoing first, then Upcoming (soonest start first), then Concluded (most recently ended
-- first). Within a group a Cubemeet with no date comes last, then name, then id, so paging with
-- an offset is stable.
-- Search: the name only, case-insensitive, contains-text. The text is trimmed, cut to 100
-- characters and its LIKE wildcards are escaped, so a search for 50% finds "50%", not everything.
-- Paging: p_limit is clamped to 1 to 50, p_offset to 0 or more. The client asks for one row more
-- than it shows to know whether another page exists.

create or replace function public.discover_cubemeets(
  p_search text default null,
  p_limit integer default 21,
  p_offset integer default 0
)
returns table (
  id uuid,
  name text,
  status text,
  location_type text,
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text,
  community_id uuid,
  community_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.name,
    c.status,
    c.location_type,
    c.start_date,
    c.start_time,
    c.end_date,
    c.end_time,
    c.time_zone,
    c.community_id,
    co.name as community_name
  from public.cubemeets c
  left join public.communities co on co.id = c.community_id
  where c.status <> 'draft'
    and (
      nullif(btrim(p_search), '') is null
      or c.name ilike
        '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        escape '\'
    )
  order by
    case c.status when 'ongoing' then 0 when 'upcoming' then 1 else 2 end,
    case when c.status <> 'concluded' then c.start_date end asc nulls last,
    case when c.status <> 'concluded' then c.start_time end asc nulls last,
    case when c.status = 'concluded' then coalesce(c.end_date, c.start_date) end desc nulls last,
    c.name,
    c.id
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0)
$$;

revoke execute on function public.discover_cubemeets(text, integer, integer) from public, anon;
grant execute on function public.discover_cubemeets(text, integer, integer) to authenticated;
