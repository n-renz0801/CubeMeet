-- D12, corrected: the first version let signed-in people run cubemeet_registration_state, which is
-- kept from the app on purpose (cubemeet_registration.test.sql). The permission is taken back and
-- list_cubemeets works the joining state out itself. It must stay the same rule as
-- cubemeet_registration_state; list_cubemeets_place.test.sql compares the two. The columns and the
-- grants of list_cubemeets are unchanged. No table and no data change.

revoke execute on function public.cubemeet_registration_state(
  text, text, timestamptz, integer, bigint
) from public, anon, authenticated;

create or replace function public.list_cubemeets(
  p_status text default null,
  p_search text default null,
  p_limit integer default 21,
  p_offset integer default 0,
  p_mine boolean default false,
  p_community_id uuid default null
)
returns table (
  id uuid,
  name text,
  status text,
  location_type text,
  venue text,
  address text,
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
  going_count integer,
  capacity integer,
  is_registered boolean,
  is_organizer boolean,
  joining text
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
    c.venue,
    c.address,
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
    going.count as going_count,
    c.registration_capacity as capacity,
    me.registered as is_registered,
    me.organizes as is_organizer,
    case
      when c.status = 'concluded' then 'concluded'
      when c.registration_override = 'closed' then 'closed'
      when c.registration_capacity is not null and going.count >= c.registration_capacity
        then 'full'
      when c.registration_override is null and c.registration_deadline is not null
        and c.registration_deadline <= now() then 'deadline_passed'
      else 'open'
    end as joining
  from public.cubemeets c
  left join public.communities co on co.id = c.community_id
  cross join lateral (select public.cubemeet_going_count(c.id) as count) going
  cross join lateral (
    select
      exists (
        select 1 from public.cubemeet_participants p
        where p.cubemeet_id = c.id and p.profile_id = (select auth.uid())
      ) as registered,
      c.creator_id = (select auth.uid())
      or exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = c.id and o.profile_id = (select auth.uid())
      ) as organizes
  ) me
  left join lateral (
    select
      array_agg(e.code order by e.sort_order) as codes,
      array_agg(e.name order by e.sort_order) as names
    from public.cubemeet_events ce
    join public.event_catalog e on e.code = ce.event_code
    where ce.cubemeet_id = c.id
  ) ev on true
  cross join lateral (
    select '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      as pattern
  ) looked
  where c.status <> 'draft'
    and (p_status is null or c.status = p_status)
    and (p_community_id is null or c.community_id = p_community_id)
    and (not coalesce(p_mine, false) or me.registered or me.organizes)
    and (
      nullif(btrim(p_search), '') is null
      or c.name ilike looked.pattern escape '\'
      or c.venue ilike looked.pattern escape '\'
      or c.address ilike looked.pattern escape '\'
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
