-- D20: Round 1 lists everyone in the event by itself (owner, 31 Dec 2026).
-- * Who picks an event is always put into its Round 1, also when a later round has started. That
--   later round goes on, and Round 1 stays finished (cubemeet_revive_round). The entry is marked
--   'late': Home and the page then lead that person to Round 1 while they have solves to do.
-- * Nobody is added to or taken out of Round 1 by hand any more. Out of Round 1 is out of the event
--   (remove_participant_event), and back is picking the event again.
-- * Who comes back starts fresh: what was decided about them before does not count.

alter table public.cubemeet_round_entries
  drop constraint cubemeet_round_entries_source_valid,
  add constraint cubemeet_round_entries_source_valid
    check (source in ('automatic', 'qualified', 'manual', 'late'));

create or replace function public.cubemeet_registration_round_one()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Left from an earlier time in this event.
  delete from public.cubemeet_round_overrides o
  using public.cubemeet_rounds r
  where r.id = o.round_id
    and r.cubemeet_id = new.cubemeet_id
    and r.event_code = new.event_code
    and o.profile_id = new.profile_id;

  update public.cubemeet_rounds
  set advancement_qualified = array_remove(advancement_qualified, new.profile_id)
  where cubemeet_id = new.cubemeet_id
    and event_code = new.event_code
    and new.profile_id = any (advancement_qualified);

  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code, source)
  select r.id, new.profile_id, new.cubemeet_id, new.event_code,
    case
      when exists (
        select 1 from public.cubemeet_rounds l
        where l.cubemeet_id = r.cubemeet_id
          and l.event_code = r.event_code
          and l.round_number > 1
          and l.status <> 'upcoming'
      ) then 'late'
      else 'automatic'
    end
  from public.cubemeet_rounds r
  where r.cubemeet_id = new.cubemeet_id
    and r.event_code = new.event_code
    and r.round_number = 1
  on conflict do nothing;
  return new;
end;
$$;

create or replace function public.add_round_entry(p_round_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_number smallint;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code, round_number into v_cubemeet, v_event, v_number
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_cubemeet and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if v_number = 1 then
    raise exception 'round_one_automatic';
  end if;

  if not exists (
    select 1 from public.cubemeet_event_registrations
    where cubemeet_id = v_cubemeet and profile_id = p_profile_id and event_code = v_event
  ) then
    raise exception 'not_registered_for_event';
  end if;

  -- Read under the lock: the round may have just started, or its start been undone.
  if exists (
    select 1 from public.cubemeet_rounds
    where id = p_round_id and status = 'upcoming'
  ) then
    raise exception 'round_not_started';
  end if;

  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code, source)
  values (p_round_id, p_profile_id, v_cubemeet, v_event, 'manual')
  on conflict do nothing;

  perform public.cubemeet_record_override(p_round_id, p_profile_id, 'include');
end;
$$;

create or replace function public.remove_round_entry(p_round_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_number smallint;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code, round_number into v_cubemeet, v_event, v_number
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_cubemeet and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if v_number = 1 then
    raise exception 'round_one_automatic';
  end if;

  delete from public.cubemeet_round_entries
  where round_id = p_round_id and profile_id = p_profile_id;

  if found then
    perform public.cubemeet_record_override(p_round_id, p_profile_id, 'exclude');
  end if;
end;
$$;

-- As in 20261228180000_advancement_changes.sql, with the latecomer.
create or replace function public.list_advancement_changes(p_round_id uuid)
returns table (profile_id uuid, change text, next_solves integer)
language sql
stable
set search_path = ''
as $$
  with r as (
    select cur.advancement_qualified
    from public.cubemeet_rounds cur
    join public.cubemeet_rounds nxt
      on nxt.cubemeet_id = cur.cubemeet_id
      and nxt.event_code = cur.event_code
      and nxt.round_number = cur.round_number + 1
    where cur.id = p_round_id
      and cur.status = 'completed'
      and nxt.status <> 'upcoming'
      and cur.advancement_confirmed_at is not null
      and cur.advancement_qualified is not null
  ),
  people as (
    select l.*
    from r
    cross join public.list_round_advancement(p_round_id) with ordinality
      as l(profile_id, qualifies, override_kind, suggested, has_next, in_next, next_solves, place)
  ),
  comes_in as (
    select p.*
    from people p
    cross join r
    where p.qualifies and not p.in_next and p.profile_id <> all (r.advancement_qualified)
      -- A latecomer counts once all their solves are in, not after the first one.
      and not exists (
        select 1
        from public.cubemeet_round_entries e
        join public.cubemeet_rounds cur on cur.id = e.round_id
        where e.round_id = p_round_id
          and e.profile_id = p.profile_id
          and e.source = 'late'
          and (
            select count(*) from public.cubemeet_solves s
            where s.round_id = e.round_id
              and s.profile_id = e.profile_id
              and s.attempt_number <= public.cubemeet_format_attempts(cur.solve_format)
          ) < public.cubemeet_format_attempts(cur.solve_format)
      )
  ),
  goes_out as (
    -- One for each who comes in, and nobody when a tie added the place.
    select p.*
    from people p
    where p.in_next and not p.qualifies
    order by p.place desc
    limit (
      select least(
        (select count(*) from comes_in),
        greatest(0,
          (select count(*) from people where in_next)
          + (select count(*) from comes_in)
          - (select count(*) from people where qualifies))
      )
    )
  )
  select i.profile_id, 'in', i.next_solves from comes_in i
  union all
  select o.profile_id, 'out', o.next_solves from goes_out o
  where exists (select 1 from comes_in)
$$;

-- As in 20261231120000_private.sql, with the latecomer.
CREATE OR REPLACE FUNCTION public.list_home_cubemeets(p_live integer DEFAULT 8, p_faces integer DEFAULT 17)
 RETURNS TABLE(place smallint, id uuid, name text, status text, location_type text, venue text, address text, start_date date, start_time time without time zone, end_date date, end_time time without time zone, time_zone text, finished_at timestamp with time zone, event_codes text[], event_names text[], going_count integer, capacity integer, registration_deadline timestamp with time zone, is_registered boolean, is_organizer boolean, joining text, friend_count integer, live_rounds jsonb, my_round jsonb, my_place jsonb, faces jsonb, kind text, is_private boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
      n.open and n.solves < n.required as waits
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
        ) as rounds,
        -- A latecomer still solves in the finished Round 1, until the event ends.
        r.status = 'ongoing' or (
          en.source = 'late'
          and exists (
            select 1 from public.cubemeet_events ce
            where ce.cubemeet_id = r.cubemeet_id
              and ce.event_code = r.event_code
              and ce.ended_at is null
          )
        ) as open
    ) n
    where j.status = 'ongoing' and r.status <> 'upcoming'
    order by
      r.cubemeet_id,
      (n.open and n.solves < n.required) desc,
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
        when j.status = 'concluded' and j.registered then 5
        when j.status = 'upcoming' and j.registered then 6
        when j.status = 'upcoming' and j.join_state = 'open' then 7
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
          case when p.rule = 5 then p.finished_at end desc,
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
    coalesce(people.faces, '[]'::jsonb),
    n.kind,
    n.is_private or (
      n.community_id is not null
      and not exists (
        select 1 from public.communities co
        where co.id = n.community_id and co.membership_type <> 'private'
      )
    )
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
    where n.rule = 5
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
$function$;

-- Everyone who is in an event but not in its Round 1 is put in once. Not in an ended event or a
-- finished Cubemeet: those stay as they are.
insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code, source)
select r.id, g.profile_id, g.cubemeet_id, g.event_code,
  case
    when exists (
      select 1 from public.cubemeet_rounds l
      where l.cubemeet_id = r.cubemeet_id
        and l.event_code = r.event_code
        and l.round_number > 1
        and l.status <> 'upcoming'
    ) then 'late'
    else 'automatic'
  end
from public.cubemeet_event_registrations g
join public.cubemeets c on c.id = g.cubemeet_id and c.status <> 'concluded'
join public.cubemeet_events e
  on e.cubemeet_id = g.cubemeet_id and e.event_code = g.event_code and e.ended_at is null
join public.cubemeet_rounds r
  on r.cubemeet_id = g.cubemeet_id and r.event_code = g.event_code and r.round_number = 1
on conflict do nothing;
