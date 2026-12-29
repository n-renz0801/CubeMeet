-- D9 (approved 30 Dec 2026): people without an account can read published Cubemeets.
--
-- Two functions, for anon only. They run as their owner because the tables stay closed to anon, so
-- the returned columns are the whole protection: name, status, dates, place (venue and address),
-- description, events, live rounds, and whether joining is open. NEVER add people, numbers, the
-- limit, organizers, the community, times, the platform, the meeting link or how to find the place.
-- Drafts are never returned. No table and no data change.

create function public.list_public_cubemeets(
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
  venue text,
  address text,
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text,
  event_codes text[],
  event_names text[],
  joining_open boolean
)
language sql
stable
security definer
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
    coalesce(ev.codes, '{}'::text[]),
    coalesce(ev.names, '{}'::text[]),
    public.cubemeet_registration_state(
      c.status, c.registration_override, c.registration_deadline, c.registration_capacity,
      public.cubemeet_going_count(c.id)
    ) = 'open'
  from public.cubemeets c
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
    and (
      nullif(btrim(p_search), '') is null
      or c.name ilike looked.pattern escape '\'
      or c.venue ilike looked.pattern escape '\'
      or c.address ilike looked.pattern escape '\'
    )
  -- The same order as list_cubemeets.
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

revoke execute on function public.list_public_cubemeets(text, text, integer, integer)
  from public, authenticated;
grant execute on function public.list_public_cubemeets(text, text, integer, integer) to anon;

-- One Cubemeet, or no row when it does not exist or is a draft. live_rounds holds one object for each
-- round that is live: {"event": "333", "round": 2, "rounds": 3}.
create function public.get_public_cubemeet(p_cubemeet_id uuid)
returns table (
  id uuid,
  name text,
  status text,
  description text,
  location_type text,
  venue text,
  address text,
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text,
  event_codes text[],
  event_names text[],
  live_rounds jsonb,
  joining_open boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.name,
    c.status,
    c.description,
    c.location_type,
    c.venue,
    c.address,
    c.start_date,
    c.start_time,
    c.end_date,
    c.end_time,
    c.time_zone,
    coalesce(ev.codes, '{}'::text[]),
    coalesce(ev.names, '{}'::text[]),
    coalesce(live.rounds, '[]'::jsonb),
    public.cubemeet_registration_state(
      c.status, c.registration_override, c.registration_deadline, c.registration_capacity,
      public.cubemeet_going_count(c.id)
    ) = 'open'
  from public.cubemeets c
  left join lateral (
    select
      array_agg(e.code order by e.sort_order) as codes,
      array_agg(e.name order by e.sort_order) as names
    from public.cubemeet_events ce
    join public.event_catalog e on e.code = ce.event_code
    where ce.cubemeet_id = c.id
  ) ev on true
  left join lateral (
    select
      jsonb_agg(
        jsonb_build_object(
          'event', r.event_code,
          'round', r.round_number,
          'rounds', (
            select count(*) from public.cubemeet_rounds other
            where other.cubemeet_id = r.cubemeet_id and other.event_code = r.event_code
          )
        )
        order by e.sort_order, r.round_number
      ) as rounds
    from public.cubemeet_rounds r
    join public.event_catalog e on e.code = r.event_code
    where r.cubemeet_id = c.id and r.status = 'ongoing' and c.status = 'ongoing'
  ) live on true
  where c.id = p_cubemeet_id and c.status <> 'draft'
$$;

revoke execute on function public.get_public_cubemeet(uuid) from public, authenticated;
grant execute on function public.get_public_cubemeet(uuid) to anon;
