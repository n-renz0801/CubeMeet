-- Phase 12 slice 12a: personal records, community records and profile statistics (PRD 10.3 to 10.6).
-- Owner decisions (23 Dec 2026): no post-conclusion corrections; approved statistics only; anyone
-- who competed in a community's concluded Cubemeets can hold its record.
-- Everything is computed on read from list_round_results, under the caller's own rights.
-- Choices (Claude's): only concluded Cubemeets count; Average of 5 and Mean of 3 both count as
-- "average"; a completed solve is a counted attempt with a time; the date of a result is the
-- Cubemeet's start, else its publish time; an equal community record stays with the earlier one,
-- and equal results in the same round share it.

-- One row per person per round of a concluded Cubemeet, for one person, one community or both.
create function public.list_concluded_results(
  p_profile_id uuid default null,
  p_community_id uuid default null
)
returns table (
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text,
  cubemeet_id uuid,
  cubemeet_name text,
  community_id uuid,
  event_code text,
  round_id uuid,
  round_number smallint,
  achieved_at timestamptz,
  single_cs integer,
  average_cs integer,
  attempts jsonb
)
language sql
stable
set search_path = ''
as $$
  select
    l.profile_id, l.display_name, l.username, l.avatar_path,
    c.id, c.name, c.community_id,
    r.event_code, r.id, r.round_number,
    coalesce(c.starts_at, c.published_at),
    l.single_cs,
    case when l.average_kind = 'time' then l.average_cs end,
    l.attempts
  from public.cubemeets c
  join public.cubemeet_rounds r on r.cubemeet_id = c.id
  cross join lateral public.list_round_results(r.id) l
  where c.status = 'concluded'
    and (p_community_id is null or c.community_id = p_community_id)
    and (
      p_profile_id is null
      or (
        l.profile_id = p_profile_id
        and exists (
          select 1 from public.cubemeet_round_entries e
          where e.round_id = r.id and e.profile_id = p_profile_id
        )
      )
    )
$$;

-- Best single and best average of one person for each event. Equal values: the first one.
create function public.list_personal_records(p_profile_id uuid)
returns table (
  event_code text,
  record_type text,
  value_cs integer,
  cubemeet_id uuid,
  cubemeet_name text,
  round_id uuid,
  round_number smallint,
  achieved_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  with v as (
    select res.*, k.record_type, k.value_cs
    from public.list_concluded_results(p_profile_id, null) res
    cross join lateral (
      values ('single', res.single_cs), ('average', res.average_cs)
    ) as k(record_type, value_cs)
    where p_profile_id is not null and k.value_cs is not null
  ),
  best as (
    select distinct on (v.event_code, v.record_type) v.*
    from v
    order by v.event_code, v.record_type, v.value_cs, v.achieved_at, v.round_number, v.round_id
  )
  select
    b.event_code, b.record_type, b.value_cs, b.cubemeet_id, b.cubemeet_name,
    b.round_id, b.round_number, b.achieved_at
  from best b
  join public.event_catalog ec on ec.code = b.event_code
  order by ec.sort_order, (b.record_type = 'average')
$$;

-- The current records of one community. A tie in the same round gives one row per holder.
create function public.list_community_records(p_community_id uuid)
returns table (
  event_code text,
  record_type text,
  value_cs integer,
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text,
  cubemeet_id uuid,
  cubemeet_name text,
  round_id uuid,
  round_number smallint,
  achieved_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  with v as (
    select res.*, k.record_type, k.value_cs
    from public.list_concluded_results(null, p_community_id) res
    cross join lateral (
      values ('single', res.single_cs), ('average', res.average_cs)
    ) as k(record_type, value_cs)
    where p_community_id is not null and k.value_cs is not null
  ),
  ranked as (
    select
      v.*,
      rank() over (
        partition by v.event_code, v.record_type
        order by v.value_cs, v.achieved_at, v.round_number, v.round_id
      ) as rk
    from v
  )
  select
    x.event_code, x.record_type, x.value_cs, x.profile_id, x.display_name, x.username,
    x.avatar_path, x.cubemeet_id, x.cubemeet_name, x.round_id, x.round_number, x.achieved_at
  from ranked x
  join public.event_catalog ec on ec.code = x.event_code
  where x.rk = 1
  order by ec.sort_order, (x.record_type = 'average'), lower(x.display_name), x.profile_id
$$;

-- The community records one person holds now.
create function public.list_profile_community_records(p_profile_id uuid)
returns table (
  community_id uuid,
  community_name text,
  event_code text,
  record_type text,
  value_cs integer,
  cubemeet_id uuid,
  cubemeet_name text,
  round_id uuid,
  round_number smallint,
  achieved_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  with mine as (
    select distinct res.community_id
    from public.list_concluded_results(p_profile_id, null) res
    where p_profile_id is not null and res.community_id is not null
  )
  select
    m.community_id, co.name, cr.event_code, cr.record_type, cr.value_cs, cr.cubemeet_id,
    cr.cubemeet_name, cr.round_id, cr.round_number, cr.achieved_at
  from mine m
  join public.communities co on co.id = m.community_id
  cross join lateral public.list_community_records(m.community_id) cr
  join public.event_catalog ec on ec.code = cr.event_code
  where cr.profile_id = p_profile_id
  order by lower(co.name), ec.sort_order, (cr.record_type = 'average')
$$;

-- PRD 10.5. A Cubemeet, event or round counts when the person started an attempt (not only DNS).
create function public.get_profile_statistics(p_profile_id uuid)
returns table (
  cubemeets integer,
  events integer,
  rounds integer,
  completed_solves integer,
  community_records integer
)
language sql
stable
set search_path = ''
as $$
  with mine as (
    select res.cubemeet_id, res.event_code, res.round_id, a.item
    from public.list_concluded_results(p_profile_id, null) res
    cross join lateral jsonb_array_elements(res.attempts) as a(item)
    where p_profile_id is not null
      and (a.item ->> 'counted')::boolean
      and a.item ->> 'kind' <> 'dns'
  )
  select
    count(distinct m.cubemeet_id)::integer,
    count(distinct m.event_code)::integer,
    count(distinct m.round_id)::integer,
    (count(*) filter (where m.item ->> 'kind' = 'time'))::integer,
    (select count(*) from public.list_profile_community_records(p_profile_id))::integer
  from mine m
$$;

revoke execute on function public.list_concluded_results(uuid, uuid) from public, anon;
grant execute on function public.list_concluded_results(uuid, uuid) to authenticated;
revoke execute on function public.list_personal_records(uuid) from public, anon;
grant execute on function public.list_personal_records(uuid) to authenticated;
revoke execute on function public.list_community_records(uuid) from public, anon;
grant execute on function public.list_community_records(uuid) to authenticated;
revoke execute on function public.list_profile_community_records(uuid) from public, anon;
grant execute on function public.list_profile_community_records(uuid) to authenticated;
revoke execute on function public.get_profile_statistics(uuid) from public, anon;
grant execute on function public.get_profile_statistics(uuid) to authenticated;
