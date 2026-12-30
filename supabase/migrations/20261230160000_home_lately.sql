-- D10 (approved 30 Dec 2026), the rest: "Lately" on Home. One function for signed-in people that runs
-- as the caller. No table and no data change.
--
-- kind says what a card is:
--   record   a community record of the last 30 days, in a community the caller is in or at a Cubemeet
--            they were in. Never a first result ever (list_round_records), only while it still is the
--            best of these days, one per person and event (the average before the single), at most two
--            per Cubemeet: the caller's own first, then friends.
--   podium   a Cubemeet of the last 30 days the caller or a friend was in, with the first three of one
--            event: the one the caller did best in when they reached the first three, else the first.
--            Someone with only DNFs has no place here.
--   friends  a Cubemeet the caller can still join that friends are in.
-- happened_at is when the Cubemeet was finished, or when the last friend joined; the newest is first.
-- people: {"id", "name", "avatar_path", "place"}: the holder, the first three, or up to three friends.
-- people_count is all friends in it for `friends`, else how many are in `people`.
create function public.list_home_lately(p_limit integer default 6)
returns table (
  kind text,
  happened_at timestamptz,
  cubemeet_id uuid,
  cubemeet_name text,
  event_code text,
  event_name text,
  community_name text,
  record_type text,
  value_cs integer,
  people jsonb,
  people_count integer,
  location_type text,
  venue text,
  address text,
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as id
  ),
  friends as (
    select case when f.requester_id = me.id then f.addressee_id else f.requester_id end as id
    from public.friendships f, me
    where f.status = 'accepted' and me.id in (f.requester_id, f.addressee_id)
  ),
  ended as (
    select
      c.id, c.name, c.community_id, c.finished_at,
      exists (
        select 1 from public.cubemeet_participants p
        where p.cubemeet_id = c.id and p.profile_id = me.id
      ) as was_in,
      exists (
        select 1 from public.cubemeet_participants p
        join friends on friends.id = p.profile_id
        where p.cubemeet_id = c.id
      ) as friend_in,
      exists (
        select 1 from public.community_members m
        where m.community_id = c.community_id and m.user_id = me.id and m.status = 'member'
      ) as in_community
    from public.cubemeets c, me
    where me.id is not null
      and c.status = 'concluded'
      and c.finished_at > now() - interval '30 days'
  ),
  -- The marks of a round are costly to work out, so only the latest ten are looked at.
  record_meets as (
    select e.* from ended e
    where e.community_id is not null and (e.was_in or e.in_community)
    order by e.finished_at desc, e.id
    limit 10
  ),
  best_records as (
    select distinct on (e.community_id, r.event_code, x.record_type)
      e.id as meet_id, e.name as meet_name, e.finished_at, e.community_id, r.event_code,
      x.record_type, x.value_cs, pr.id as holder_id, pr.display_name, pr.avatar_path,
      case when pr.id = me.id then 0 when pr.id in (select f.id from friends f) then 1 else 2 end
        as nearness
    from record_meets e
    cross join me
    join public.cubemeet_rounds r on r.cubemeet_id = e.id
    cross join lateral public.list_round_records(r.id) x
    join public.profiles pr on pr.id = x.profile_id and pr.deleted_at is null
    where x.mark = 'community'
    order by e.community_id, r.event_code, x.record_type, x.value_cs, nearness,
      lower(pr.display_name), pr.id
  ),
  per_person as (
    select distinct on (b.meet_id, b.holder_id, b.event_code) b.*
    from best_records b
    order by b.meet_id, b.holder_id, b.event_code, b.record_type
  ),
  records as (
    select p.*, ec.name as event_name,
      row_number() over (
        partition by p.meet_id order by p.nearness, ec.sort_order, p.holder_id
      ) as number
    from per_person p
    join public.event_catalog ec on ec.code = p.event_code
  ),
  podium_meets as (
    select e.* from ended e
    where e.was_in or e.friend_in
    order by e.finished_at desc, e.id
    limit 10
  ),
  finals as (
    select distinct on (e.id)
      e.id as meet_id, e.name as meet_name, e.finished_at, ec.code, ec.name as event_name,
      top.people, top.people_count
    from podium_meets e
    cross join me
    join public.cubemeet_rounds r on r.cubemeet_id = e.id
    join public.event_catalog ec on ec.code = r.event_code
    cross join lateral (
      select
        jsonb_agg(
          jsonb_build_object(
            'id', t.profile_id, 'name', t.display_name, 'avatar_path', t.avatar_path,
            'place', t.result_rank
          )
          order by t.number
        ) as people,
        count(*)::integer as people_count,
        min(t.result_rank) filter (where t.profile_id = me.id) as my_place
      from (
        select l.profile_id, l.display_name, l.avatar_path, l.result_rank,
          row_number() over (
            order by l.result_rank, l.profile_id <> me.id, lower(l.display_name), l.profile_id
          ) as number
        from public.list_round_results(r.id) l
        where l.result_rank <= 3 and l.single_cs is not null
      ) t
      where t.number <= 3
    ) top
    where top.people_count > 0
      and not exists (
        select 1 from public.cubemeet_rounds later
        where later.cubemeet_id = r.cubemeet_id and later.event_code = r.event_code
          and later.round_number > r.round_number
      )
    order by e.id, top.my_place nulls last, ec.sort_order
  ),
  -- Open for joining: the same rule as in list_home_cubemeets.
  joinable as (
    select c.*, f.people, f.people_count, f.joined_at
    from public.cubemeets c
    cross join me
    cross join lateral (
      select
        jsonb_agg(
          jsonb_build_object(
            'id', t.id, 'name', t.display_name, 'avatar_path', t.avatar_path, 'place', null
          )
          order by t.number
        ) filter (where t.number <= 3) as people,
        count(*)::integer as people_count,
        max(t.registered_at) as joined_at
      from (
        select pr.id, pr.display_name, pr.avatar_path, p.registered_at,
          row_number() over (order by p.registered_at, pr.id) as number
        from public.cubemeet_participants p
        join friends on friends.id = p.profile_id
        join public.profiles pr on pr.id = p.profile_id and pr.deleted_at is null
        where p.cubemeet_id = c.id
      ) t
    ) f
    where c.status = 'upcoming'
      and f.people_count > 0
      and (
        c.start_date is null
        or coalesce(c.end_date, c.start_date) >= (now() at time zone c.time_zone)::date
      )
      and not exists (
        select 1 from public.cubemeet_participants p
        where p.cubemeet_id = c.id and p.profile_id = me.id
      )
      and c.registration_override is distinct from 'closed'
      and (
        c.registration_capacity is null
        or public.cubemeet_going_count(c.id) < c.registration_capacity
      )
      and (
        c.registration_override is not null
        or c.registration_deadline is null
        or c.registration_deadline > now()
      )
  ),
  cards as (
    select 2 as sort, 'record' as kind, r.finished_at as happened_at, r.meet_id, r.meet_name,
      r.event_code, r.event_name, co.name as community_name, r.record_type, r.value_cs,
      jsonb_build_array(
        jsonb_build_object(
          'id', r.holder_id, 'name', r.display_name, 'avatar_path', r.avatar_path, 'place', null
        )
      ) as people,
      1 as people_count, r.number,
      null::text as location_type, null::text as venue, null::text as address,
      null::date as start_date, null::time as start_time, null::date as end_date,
      null::time as end_time, null::text as time_zone
    from records r
    join public.communities co on co.id = r.community_id
    where r.number <= 2
    union all
    select 1, 'podium', f.finished_at, f.meet_id, f.meet_name, f.code, f.event_name, null, null, null,
      f.people, f.people_count, 1, null, null, null, null, null, null, null, null
    from finals f
    union all
    select 3, 'friends', j.joined_at, j.id, j.name, null, null, null, null, null,
      j.people, j.people_count, 1, j.location_type, j.venue, j.address, j.start_date, j.start_time,
      j.end_date, j.end_time, j.time_zone
    from joinable j
  )
  select
    k.kind, k.happened_at, k.meet_id, k.meet_name, k.event_code, k.event_name, k.community_name,
    k.record_type, k.value_cs, k.people, k.people_count, k.location_type, k.venue, k.address,
    k.start_date, k.start_time, k.end_date, k.end_time, k.time_zone
  from cards k
  order by k.happened_at desc, k.meet_id, k.sort, k.number
  limit least(greatest(p_limit, 1), 20)
$$;

revoke execute on function public.list_home_lately(integer) from public, anon;
grant execute on function public.list_home_lately(integer) to authenticated;
