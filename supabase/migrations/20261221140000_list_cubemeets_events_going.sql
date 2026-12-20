-- The Cubemeets tab card shows the events of each Cubemeet and how many people are going
-- (owner decision 21 Dec 2026). One call returns everything, so the app makes no query per card.
--
-- 1. cubemeet_going_count: the number of registered people of a published Cubemeet, counted
--    exactly like get_registration (every row of cubemeet_participants). It is security definer
--    only because the participants table is not read directly; it returns a bare number and
--    never says who registered. A draft counts as zero.
-- 2. list_cubemeets gets four more columns: event_codes and event_names (all events of the
--    Cubemeet in catalog order, empty arrays when there are none), event_count and going_count.
--    Filter, search, order and paging are unchanged. The function still reads as the caller.
--    Its returned columns change, so it is dropped and created again, with its grants.

create function public.cubemeet_going_count(p_cubemeet_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.cubemeet_participants p
  join public.cubemeets c on c.id = p.cubemeet_id
  where p.cubemeet_id = p_cubemeet_id
    and c.status <> 'draft'
$$;

revoke execute on function public.cubemeet_going_count(uuid) from public, anon;
grant execute on function public.cubemeet_going_count(uuid) to authenticated;

drop function public.list_cubemeets(text, text, integer, integer);

create function public.list_cubemeets(
  p_status text default null,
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
  community_name text,
  event_codes text[],
  event_names text[],
  event_count integer,
  going_count integer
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
    co.name as community_name,
    coalesce(ev.codes, '{}'::text[]) as event_codes,
    coalesce(ev.names, '{}'::text[]) as event_names,
    coalesce(cardinality(ev.codes), 0) as event_count,
    public.cubemeet_going_count(c.id) as going_count
  from public.cubemeets c
  left join public.communities co on co.id = c.community_id
  left join lateral (
    select
      array_agg(e.code order by e.sort_order) as codes,
      array_agg(e.name order by e.sort_order) as names
    from public.cubemeet_events ce
    join public.event_catalog e on e.code = ce.event_code
    where ce.cubemeet_id = c.id
  ) ev on true
  where c.status <> 'draft'
    and (p_status is null or c.status = p_status)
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

revoke execute on function public.list_cubemeets(text, text, integer, integer) from public, anon;
grant execute on function public.list_cubemeets(text, text, integer, integer) to authenticated;
