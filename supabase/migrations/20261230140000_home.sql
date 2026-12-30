-- D10 (approved 30 Dec 2026), part 2: what Home reads. Three functions for signed-in people. They
-- run as the caller, so the read rules of the tables decide what comes back; drafts never do.
-- People without an account use list_public_cubemeets. No table and no data change.

-- The Cubemeets Home can put on its stage, the one that belongs there first. `place` is the rule:
--   1 live, and a round waits for the caller's solves
--   2 live, and the caller is in it
--   3 live, and the caller can still join (one with friends in it comes first)
--   4 live, closed to new people
--   5 the next one the caller is in
--   6 the next one the caller could join
--   7 one the caller was in that finished in the last three days
-- Equal ones: the one that started first. At most p_live live ones and one each of 5, 6 and 7. One
-- that was never started stops being "next" when its last day is over.
--
-- live_rounds: {"event", "round", "rounds"} for every live round.
-- my_round: {"round_id", "event", "round", "rounds", "solves", "required"}: the open round the caller
--   still has solves in, one already begun first; else the last live or finished round they were in.
-- my_place: {"event", "place"}, the caller's best place in a last round, only for 7.
-- faces: up to p_faces other people in it, friends first: {"id", "name", "avatar_path", "friend"}.
create function public.list_home_cubemeets(
  p_live integer default 8,
  p_faces integer default 17
)
returns table (
  place smallint,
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
  finished_at timestamptz,
  event_codes text[],
  event_names text[],
  going_count integer,
  capacity integer,
  registration_deadline timestamptz,
  is_registered boolean,
  is_organizer boolean,
  joining text,
  friend_count integer,
  live_rounds jsonb,
  my_round jsonb,
  my_place jsonb,
  faces jsonb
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
  known as (
    select
      c.*,
      exists (
        select 1 from public.cubemeet_participants p, me
        where p.cubemeet_id = c.id and p.profile_id = me.id
      ) as registered,
      public.cubemeet_going_count(c.id) as going
    from public.cubemeets c
    where c.status = 'ongoing'
      or (
        c.status = 'upcoming'
        and (
          c.start_date is null
          or coalesce(c.end_date, c.start_date) >= (now() at time zone c.time_zone)::date
        )
      )
      or (c.status = 'concluded' and c.finished_at > now() - interval '3 days')
  ),
  -- The same rule as cubemeet_registration_state, which the app may not call.
  joinable as (
    select k.*,
      case
        when k.status = 'concluded' then 'concluded'
        when k.registration_override = 'closed' then 'closed'
        when k.registration_capacity is not null and k.going >= k.registration_capacity then 'full'
        when k.registration_override is null and k.registration_deadline is not null
          and k.registration_deadline <= now() then 'deadline_passed'
        else 'open'
      end as join_state
    from known k
  ),
  mine as (
    select distinct on (r.cubemeet_id)
      r.cubemeet_id,
      jsonb_build_object(
        'round_id', r.id, 'event', r.event_code, 'round', r.round_number, 'rounds', n.rounds,
        'solves', n.solves, 'required', n.required
      ) as round,
      r.status = 'ongoing' and n.solves < n.required as waits
    from joinable j
    join public.cubemeet_rounds r on r.cubemeet_id = j.id
    join public.event_catalog e on e.code = r.event_code
    join public.cubemeet_round_entries en on en.round_id = r.id
    join me on me.id = en.profile_id
    cross join lateral (
      select
        public.cubemeet_format_attempts(r.solve_format)::integer as required,
        (
          select count(*)::integer from public.cubemeet_solves s
          where s.round_id = r.id and s.profile_id = me.id
            and s.attempt_number <= public.cubemeet_format_attempts(r.solve_format)
        ) as solves,
        (
          select count(*)::integer from public.cubemeet_rounds o
          where o.cubemeet_id = r.cubemeet_id and o.event_code = r.event_code
        ) as rounds
    ) n
    where j.status = 'ongoing' and r.status <> 'upcoming'
    order by
      r.cubemeet_id,
      (r.status = 'ongoing' and n.solves < n.required) desc,
      (r.status = 'ongoing') desc,
      (n.solves > 0) desc,
      e.sort_order,
      r.round_number desc
  ),
  placed as (
    select
      j.*,
      m.round as mine_round,
      f.count as friend_total,
      case
        when j.status = 'ongoing' and j.registered and m.waits then 1
        when j.status = 'ongoing' and j.registered then 2
        when j.status = 'ongoing' and j.join_state = 'open' then 3
        when j.status = 'ongoing' then 4
        when j.status = 'upcoming' and j.registered then 5
        when j.status = 'upcoming' and j.join_state = 'open' then 6
        when j.status = 'concluded' and j.registered then 7
      end::smallint as rule
    from joinable j
    left join mine m on m.cubemeet_id = j.id
    cross join lateral (
      select count(*)::integer as count
      from public.cubemeet_participants p
      join friends on friends.id = p.profile_id
      where p.cubemeet_id = j.id
    ) f
  ),
  numbered as (
    select p.*,
      row_number() over (
        partition by case when p.rule <= 4 then 0 else p.rule end
        order by
          p.rule,
          case when p.rule = 3 then p.friend_total = 0 end,
          case when p.rule = 7 then p.finished_at end desc,
          p.start_date nulls last,
          p.start_time nulls last,
          p.name,
          p.id
      ) as number
    from placed p
    where p.rule is not null
  )
  select
    n.rule,
    n.id,
    n.name,
    n.status,
    n.location_type,
    n.venue,
    n.address,
    n.start_date,
    n.start_time,
    n.end_date,
    n.end_time,
    n.time_zone,
    n.finished_at,
    coalesce(ev.codes, '{}'::text[]),
    coalesce(ev.names, '{}'::text[]),
    n.going,
    n.registration_capacity,
    n.registration_deadline,
    n.registered,
    n.creator_id = me.id
      or exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = n.id and o.profile_id = me.id
      ),
    n.join_state,
    n.friend_total,
    coalesce(live.rounds, '[]'::jsonb),
    n.mine_round,
    came.place,
    coalesce(people.faces, '[]'::jsonb)
  from numbered n
  cross join me
  left join lateral (
    select
      array_agg(e.code order by e.sort_order) as codes,
      array_agg(e.name order by e.sort_order) as names
    from public.cubemeet_events ce
    join public.event_catalog e on e.code = ce.event_code
    where ce.cubemeet_id = n.id
  ) ev on true
  left join lateral (
    select jsonb_agg(
      jsonb_build_object(
        'event', r.event_code,
        'round', r.round_number,
        'rounds', (
          select count(*) from public.cubemeet_rounds o
          where o.cubemeet_id = r.cubemeet_id and o.event_code = r.event_code
        )
      )
      order by e.sort_order, r.round_number
    ) as rounds
    from public.cubemeet_rounds r
    join public.event_catalog e on e.code = r.event_code
    where r.cubemeet_id = n.id and r.status = 'ongoing' and n.status = 'ongoing'
  ) live on true
  left join lateral (
    select jsonb_build_object('event', r.event_code, 'place', res.result_rank) as place
    from public.cubemeet_rounds r
    join public.event_catalog e on e.code = r.event_code
    join public.cubemeet_round_entries en on en.round_id = r.id and en.profile_id = me.id
    cross join lateral public.list_round_results(r.id) res
    where n.rule = 7
      and r.cubemeet_id = n.id
      and res.profile_id = me.id
      and res.result_rank is not null
      and not exists (
        select 1 from public.cubemeet_rounds later
        where later.cubemeet_id = r.cubemeet_id and later.event_code = r.event_code
          and later.round_number > r.round_number
      )
    order by res.result_rank, e.sort_order
    limit 1
  ) came on true
  left join lateral (
    select jsonb_agg(
      jsonb_build_object(
        'id', x.id, 'name', x.display_name, 'avatar_path', x.avatar_path, 'friend', x.friend
      )
      order by x.friend desc, x.registered_at, x.id
    ) as faces
    from (
      select pr.id, pr.display_name, pr.avatar_path, p.registered_at,
        pr.id in (select friends.id from friends) as friend
      from public.cubemeet_participants p
      join public.profiles pr on pr.id = p.profile_id
      where p.cubemeet_id = n.id and pr.id <> me.id and pr.deleted_at is null
      order by friend desc, p.registered_at, pr.id
      limit least(greatest(p_faces, 0), 53)
    ) x
  ) people on true
  where me.id is not null
    and n.number <= case when n.rule <= 4 then least(greatest(p_live, 1), 20) else 1 end
  order by
    case when n.rule <= 4 then 0 else n.rule end,
    n.number
$$;

-- Rounds that wait for a tap of the caller, who runs that Cubemeet: a finished round whose next
-- round has not started. round_id is the finished one, next_round the one to start.
create function public.list_home_waiting()
returns table (
  cubemeet_id uuid,
  cubemeet_name text,
  round_id uuid,
  event_code text,
  event_name text,
  next_round smallint,
  rounds integer,
  finished_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.name,
    r.id,
    e.code,
    e.name,
    next.round_number,
    (
      select count(*)::integer from public.cubemeet_rounds o
      where o.cubemeet_id = r.cubemeet_id and o.event_code = r.event_code
    ),
    (select count(*)::integer from public.cubemeet_round_entries en where en.round_id = r.id)
  from public.cubemeet_organizers o
  join public.cubemeets c on c.id = o.cubemeet_id
  join public.cubemeet_rounds r on r.cubemeet_id = c.id
  join public.cubemeet_rounds next
    on next.cubemeet_id = r.cubemeet_id
    and next.event_code = r.event_code
    and next.round_number = r.round_number + 1
  join public.event_catalog e on e.code = r.event_code
  where o.profile_id = (select auth.uid())
    and c.status = 'ongoing'
    and r.status = 'completed'
    and next.status = 'upcoming'
  order by c.start_date nulls last, c.start_time nulls last, c.name, c.id, e.sort_order
  limit 20
$$;

-- People the caller has cubed with: in the same live or finished Cubemeet, the latest one first.
create function public.list_cubed_with(p_limit integer default 17)
returns table (
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select pr.id, pr.display_name, pr.username, pr.avatar_path
  from public.cubemeet_participants mine
  join public.cubemeets c on c.id = mine.cubemeet_id and c.status in ('ongoing', 'concluded')
  join public.cubemeet_participants p on p.cubemeet_id = c.id and p.profile_id <> mine.profile_id
  join public.profiles pr on pr.id = p.profile_id and pr.deleted_at is null
  where mine.profile_id = (select auth.uid())
  group by pr.id
  order by max(coalesce(c.finished_at, now())) desc, count(*) desc, lower(pr.display_name), pr.id
  limit least(greatest(p_limit, 1), 53)
$$;

revoke execute on function public.list_home_cubemeets(integer, integer) from public, anon;
grant execute on function public.list_home_cubemeets(integer, integer) to authenticated;
revoke execute on function public.list_home_waiting() from public, anon;
grant execute on function public.list_home_waiting() to authenticated;
revoke execute on function public.list_cubed_with(integer) from public, anon;
grant execute on function public.list_cubed_with(integer) to authenticated;
