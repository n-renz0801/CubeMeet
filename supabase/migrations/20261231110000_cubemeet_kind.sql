-- D16 (approved 30 Dec 2026): a Cubemeet is Competitive (its times count for records) or Casual (they
-- don't). Everything that exists becomes Competitive. The kind can change until the start.
--
-- Casual stays out of personal and community records, the marks next to times, the results of a
-- profile and the record cards of Home, and its times are no "earlier" times for others either. Its
-- standings, winners and podium stay, and it is in the list of finished Cubemeets on a profile.
--
-- save_cubemeet_plan and update_cubemeet get p_kind at the end; without it nothing changes, so an
-- older app keeps working. The list, Home and visitor functions return kind as their last column.

alter table public.cubemeets
  add column kind text not null default 'competitive',
  add constraint cubemeets_kind_valid check (kind in ('competitive', 'casual'));

-- 1. Saving and editing.
drop function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
  text, uuid, jsonb
);

-- p_events is as in 20261223180000_plan_advancement_spares.sql.
create function public.save_cubemeet_plan(
  p_id uuid,
  p_publish boolean,
  p_draft_step smallint,
  p_name text,
  p_description text,
  p_location_type text,
  p_venue text,
  p_address text,
  p_instructions text,
  p_platform text,
  p_link text,
  p_start_date date,
  p_start_time time,
  p_end_date date,
  p_end_time time,
  p_time_zone text,
  p_community_id uuid,
  p_events jsonb,
  p_kind text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_event jsonb;
  v_code text;
  v_format text;
  v_number bigint;
  v_setting jsonb;
  v_method text;
  v_value integer;
  v_spares integer;
begin
  if p_id is not null and not exists (
    select 1 from public.cubemeets
    where id = p_id and creator_id = (select auth.uid()) and status = 'draft'
  ) then
    raise exception 'draft_not_found';
  end if;

  -- Checks the sign-in, the fields and the community, and writes the Cubemeet.
  v_id := public.save_cubemeet(
    p_id, p_publish, p_draft_step, p_name, p_description, p_location_type, p_venue, p_address,
    p_instructions, p_platform, p_link, p_start_date, p_start_time, p_end_date, p_end_time,
    p_time_zone, p_community_id
  );

  if p_kind is not null then
    update public.cubemeets set kind = p_kind where id = v_id;
  end if;

  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'invalid_events';
  end if;

  -- A draft has no registrations or solves, so its events are simply replaced.
  delete from public.cubemeet_events where cubemeet_id = v_id;

  for v_event in select value from jsonb_array_elements(p_events) loop
    v_code := v_event ->> 'code';
    if not exists (select 1 from public.event_catalog where code = v_code and is_active)
      or exists (
        select 1 from public.cubemeet_events where cubemeet_id = v_id and event_code = v_code
      )
      or jsonb_typeof(v_event -> 'formats') is distinct from 'array' then
      raise exception 'invalid_events';
    end if;

    insert into public.cubemeet_events (cubemeet_id, event_code) values (v_id, v_code);

    for v_format, v_number in
      select value, ordinality
      from jsonb_array_elements_text(v_event -> 'formats') with ordinality
    loop
      if public.cubemeet_format_attempts(v_format) is null then
        raise exception 'invalid_format';
      end if;

      v_setting := v_event -> 'settings' -> (v_number - 1)::integer;
      v_method := coalesce(v_setting ->> 'method', 'all');
      v_value := case when v_method = 'all' then null else (v_setting ->> 'value')::integer end;
      v_spares := coalesce((v_setting ->> 'spares')::integer, 2);

      if v_method not in ('all', 'top_n', 'top_percent')
        or (v_method = 'top_n' and (v_value is null or v_value not between 1 and 999))
        or (v_method = 'top_percent' and (v_value is null or v_value not between 1 and 100)) then
        raise exception 'invalid_qualification';
      end if;
      if v_spares not between 0 and 5 then
        raise exception 'invalid_events';
      end if;

      insert into public.cubemeet_rounds (
        cubemeet_id, event_code, round_number, solve_format,
        qualify_method, qualify_value, spare_count
      )
      values (v_id, v_code, v_number, v_format, v_method, v_value, v_spares);
    end loop;
  end loop;

  return v_id;
end;
$$;

revoke execute on function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
  text, uuid, jsonb, text
)
  from public, anon;
grant execute on function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
  text, uuid, jsonb, text
)
  to authenticated;

drop function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid
);

-- Extra error: kind_locked (another kind after the start).
create function public.update_cubemeet(
  p_id uuid,
  p_name text,
  p_description text,
  p_location_type text,
  p_venue text,
  p_address text,
  p_instructions text,
  p_platform text,
  p_link text,
  p_start_date date,
  p_start_time time,
  p_end_date date,
  p_end_time time,
  p_time_zone text,
  p_community_id uuid,
  p_kind text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
  v_community uuid;
  v_kind text;
  v_is_organizer boolean;
  v_name text := btrim(coalesce(p_name, ''));
  v_type text := coalesce(p_location_type, 'none');
  v_venue text := nullif(btrim(coalesce(p_venue, '')), '');
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_instructions text := nullif(btrim(coalesce(p_instructions, '')), '');
  v_platform text := nullif(btrim(coalesce(p_platform, '')), '');
  v_link text := nullif(btrim(coalesce(p_link, '')), '');
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status, community_id, kind into v_creator, v_status, v_community, v_kind
  from public.cubemeets
  where id = p_id
  for update;

  v_is_organizer := exists (
    select 1 from public.cubemeet_organizers where cubemeet_id = p_id and profile_id = v_user
  );

  if not found
    or (v_creator <> v_user and not v_is_organizer)
    or v_status not in ('upcoming', 'ongoing') then
    raise exception 'cubemeet_not_found';
  end if;

  if v_name = '' then
    raise exception 'name_required';
  end if;

  if p_community_id is distinct from v_community then
    if v_creator <> v_user then
      raise exception 'not_community_owner';
    end if;
    if p_community_id is not null
      and not exists (
        select 1 from public.communities where id = p_community_id and owner_id = v_user
      ) then
      raise exception 'not_community_owner';
    end if;
  end if;

  if p_kind is not null and p_kind <> v_kind and v_status <> 'upcoming' then
    raise exception 'kind_locked';
  end if;

  -- Keep only the fields of the chosen location type.
  if v_type <> 'physical' then
    v_venue := null;
    v_address := null;
    v_instructions := null;
  end if;
  if v_type <> 'online' then
    v_platform := null;
    v_link := null;
  end if;

  update public.cubemeets
  set name = v_name,
      description = nullif(btrim(coalesce(p_description, '')), ''),
      location_type = v_type,
      venue = v_venue,
      address = v_address,
      instructions = v_instructions,
      platform = v_platform,
      link = v_link,
      start_date = p_start_date,
      start_time = p_start_time,
      end_date = p_end_date,
      end_time = p_end_time,
      time_zone = coalesce(nullif(btrim(coalesce(p_time_zone, '')), ''), 'UTC'),
      community_id = p_community_id,
      kind = coalesce(p_kind, v_kind),
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$$;

revoke execute on function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid, text
)
  from public, anon;
grant execute on function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid, text
)
  to authenticated;

-- 2. Records and marks: only Competitive ones count. Signatures and grants stay.
create or replace function public.list_concluded_results(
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
    and c.kind = 'competitive'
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

-- As in 20261228190000_round_records.sql.
create or replace function public.list_round_records(p_round_id uuid)
returns table (
  profile_id uuid, record_type text, attempt_number smallint, value_cs integer, mark text
)
language sql
stable
set search_path = ''
as $$
  with here as (
    select r.id, r.cubemeet_id, r.event_code, r.round_number, c.community_id, c.status,
      coalesce(c.starts_at, c.published_at) as held_at
    from public.cubemeet_rounds r
    join public.cubemeets c on c.id = r.cubemeet_id
    where r.id = p_round_id and c.kind = 'competitive'
  ),
  results as (
    select l.*, case when l.average_kind = 'time' then l.average_cs end as average_time
    from here h
    cross join lateral public.list_round_results(h.id) l
  ),
  now_here as (
    select x.profile_id, k.record_type, k.value_cs,
      case when k.record_type = 'single' then (
        select min((a ->> 'attempt')::smallint)
        from jsonb_array_elements(x.attempts) a
        where (a ->> 'counted')::boolean and (a ->> 'cs')::integer = x.single_cs
      ) end as attempt_number
    from results x
    cross join lateral (
      values ('single', x.single_cs), ('average', x.average_time)
    ) as k(record_type, value_cs)
    where k.value_cs is not null
  ),
  earlier_rounds as (
    select r.id, (c.community_id = h.community_id) is true as same_community
    from here h
    join public.cubemeet_rounds r on r.event_code = h.event_code
    join public.cubemeets c on c.id = r.cubemeet_id
    where c.kind = 'competitive'
      and (
        (r.cubemeet_id = h.cubemeet_id and r.round_number < h.round_number)
          or (
            c.id <> h.cubemeet_id
            and c.status = 'concluded'
            and (h.status <> 'concluded' or coalesce(c.starts_at, c.published_at) < h.held_at)
            and (
              c.community_id = h.community_id
              or exists (
                select 1
                from public.cubemeet_round_entries e
                join results x on x.profile_id = e.profile_id
                where e.round_id = r.id
              )
            )
          )
      )
  ),
  before as (
    select l.profile_id, k.record_type, k.value_cs, r.same_community
    from earlier_rounds r
    cross join lateral public.list_round_results(r.id) l
    cross join lateral (
      values
        ('single', l.single_cs),
        ('average', case when l.average_kind = 'time' then l.average_cs end)
    ) as k(record_type, value_cs)
    where k.value_cs is not null
  ),
  compared as (
    select n.*,
      min(n.value_cs) over (partition by n.record_type) as best_here,
      (
        select min(b.value_cs) from before b
        where b.record_type = n.record_type and b.profile_id = n.profile_id
      ) as own_best,
      (
        select min(b.value_cs) from before b
        where b.record_type = n.record_type and b.same_community
      ) as community_best
    from now_here n
  )
  select m.profile_id, m.record_type, m.attempt_number, m.value_cs, m.mark
  from (
    select x.*,
      case
        when x.value_cs = x.best_here and x.value_cs < x.community_best then 'community'
        when x.value_cs < x.own_best then 'personal'
      end as mark
    from compared x
  ) m
  where m.mark is not null
  order by (m.record_type = 'average'), m.value_cs, m.profile_id
$$;

-- As in 20261230180000_profile_results.sql.
create or replace function public.list_profile_results(p_profile_id uuid)
returns table (
  event_code text,
  event_name text,
  cubemeet_id uuid,
  cubemeet_name text,
  start_date date,
  held_at timestamptz,
  round_id uuid,
  round_number smallint,
  is_last_round boolean,
  solve_format text,
  place integer,
  single_cs integer,
  average_cs integer,
  average_kind text,
  attempts jsonb,
  single_pr_attempt smallint,
  average_pr boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with mine as (
    select
      r.event_code, ec.name as event_name, ec.sort_order,
      c.id as meet_id, c.name as meet_name, c.start_date,
      coalesce(c.starts_at, c.published_at) as held_at,
      r.id as round_id, r.round_number, r.solve_format,
      not exists (
        select 1 from public.cubemeet_rounds later
        where later.cubemeet_id = r.cubemeet_id and later.event_code = r.event_code
          and later.round_number > r.round_number
      ) as is_last_round,
      l.result_rank, l.single_cs, l.average_cs, l.average_kind, l.attempts
    from public.cubemeet_round_entries e
    join public.cubemeet_rounds r on r.id = e.round_id
    join public.cubemeets c on c.id = r.cubemeet_id
    join public.event_catalog ec on ec.code = r.event_code
    cross join lateral public.list_round_results(r.id) l
    where p_profile_id is not null
      and e.profile_id = p_profile_id
      and l.profile_id = p_profile_id
      and c.status = 'concluded'
      and c.kind = 'competitive'
      and l.submitted > 0
  ),
  compared as (
    select m.*,
      min(m.single_cs) over before as single_before,
      min(m.average_cs) over before as average_before
    from mine m
    window before as (
      partition by m.event_code
      order by m.held_at, m.meet_id, m.round_number
      rows between unbounded preceding and 1 preceding
    )
  )
  select
    x.event_code, x.event_name, x.meet_id, x.meet_name, x.start_date, x.held_at,
    x.round_id, x.round_number, x.is_last_round, x.solve_format,
    x.result_rank, x.single_cs, x.average_cs, x.average_kind, x.attempts,
    case when x.single_cs < x.single_before then (
      select min((a ->> 'attempt')::smallint)
      from jsonb_array_elements(x.attempts) a
      where (a ->> 'counted')::boolean and (a ->> 'cs')::integer = x.single_cs
    ) end,
    coalesce(x.average_cs < x.average_before, false)
  from compared x
  order by x.sort_order, x.held_at desc, x.meet_id, x.round_number desc
$$;

-- As in 20261230160000_home_lately.sql: a Casual one can still be a podium or friends card.
create or replace function public.list_home_lately(p_limit integer default 6)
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
      c.id, c.name, c.kind, c.community_id, c.finished_at,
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
    where e.kind = 'competitive'
      and e.community_id is not null
      and (e.was_in or e.in_community)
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

-- 3. Reading the kind. A new column means dropping the function first; the rest is unchanged.

drop function public.list_cubemeets(text, text, integer, integer, boolean, uuid);

-- As in 20261230120000_list_cubemeets_joining.sql.
create function public.list_cubemeets(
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
  joining text,
  kind text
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
    end as joining,
    c.kind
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

revoke execute on function public.list_cubemeets(text, text, integer, integer, boolean, uuid)
  from public, anon;
grant execute on function public.list_cubemeets(text, text, integer, integer, boolean, uuid)
  to authenticated;

drop function public.list_home_cubemeets(integer, integer);

-- As in 20261230150000_home_ended_first.sql.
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
  faces jsonb,
  kind text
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
    n.kind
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
$$;

revoke execute on function public.list_home_cubemeets(integer, integer)
  from public, anon;
grant execute on function public.list_home_cubemeets(integer, integer)
  to authenticated;

drop function public.list_public_cubemeets(text, text, integer, integer);

-- As in 20261230110000_public_cubemeets.sql.
-- Runs as its owner for people without an account: the columns are the whole protection.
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
  joining_open boolean,
  kind text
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
    ) = 'open',
    c.kind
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
grant execute on function public.list_public_cubemeets(text, text, integer, integer)
  to anon;

drop function public.get_public_cubemeet(uuid);

-- As in 20261230110000_public_cubemeets.sql.
-- Runs as its owner for people without an account: the columns are the whole protection.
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
  joining_open boolean,
  kind text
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
    ) = 'open',
    c.kind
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

revoke execute on function public.get_public_cubemeet(uuid)
  from public, authenticated;
grant execute on function public.get_public_cubemeet(uuid)
  to anon;
