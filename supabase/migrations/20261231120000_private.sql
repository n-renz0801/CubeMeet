-- D17 (approved 30 Dec 2026): private Cubemeets and communities. People without access don't find a
-- private one in lists, search or Home and can't open it. It is still named on profiles and records.
--
-- A Cubemeet is private by its own switch (is_private) or because its community is private.
-- It opens for its creator, organizers, participants, the person it is offered to and anyone who
-- opened its link; in a private community also for everyone who can open that community.
-- A private community opens for its owner, members, people who asked, were invited or were offered
-- it, and anyone who opened its link. The link functions come with D18.

alter table public.cubemeets add column is_private boolean not null default false;

alter table public.communities
  drop constraint communities_membership_type_valid,
  add constraint communities_membership_type_valid
    check (membership_type in ('open', 'approval', 'private'));

-- 1. Two tables that only functions reach: no grants and no policies.
create table public.share_links (
  code text primary key,
  cubemeet_id uuid unique references public.cubemeets(id) on delete cascade,
  community_id uuid unique references public.communities(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint share_links_one_target check (num_nonnulls(cubemeet_id, community_id) = 1)
);
alter table public.share_links enable row level security;

-- Who opened a private link, or withdrew and may still look.
create table public.link_access (
  profile_id uuid not null references public.profiles(id),
  cubemeet_id uuid references public.cubemeets(id) on delete cascade,
  community_id uuid references public.communities(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint link_access_one_target check (num_nonnulls(cubemeet_id, community_id) = 1),
  constraint link_access_cubemeet_unique unique (profile_id, cubemeet_id),
  constraint link_access_community_unique unique (profile_id, community_id)
);
alter table public.link_access enable row level security;
create index link_access_cubemeet_id_idx on public.link_access (cubemeet_id);
create index link_access_community_id_idx on public.link_access (community_id);

-- 2. Who may open what. The first two return only ids of the person who asks, so nothing leaks.
create function public.my_private_community_ids()
returns setof uuid
language sql
stable security definer
set search_path = ''
as $$
  with me as (select (select auth.uid()) as id)
  select c.id
  from public.communities c, me
  where c.membership_type = 'private'
    and (
      c.owner_id = me.id
      or exists (
        select 1 from public.community_members m
        where m.community_id = c.id and m.user_id = me.id
      )
      or exists (
        select 1 from public.community_invitations i
        where i.community_id = c.id and i.invitee_id = me.id and i.status = 'pending'
      )
      or exists (
        select 1 from public.community_ownership_transfers t
        where t.community_id = c.id and t.to_user_id = me.id and t.status = 'pending'
      )
      or exists (
        select 1 from public.link_access l
        where l.community_id = c.id and l.profile_id = me.id
      )
    )
$$;

create function public.my_cubemeet_ids()
returns setof uuid
language sql
stable security definer
set search_path = ''
as $$
  select c.id from public.cubemeets c where c.creator_id = (select auth.uid())
  union
  select o.cubemeet_id from public.cubemeet_organizers o where o.profile_id = (select auth.uid())
  union
  select p.cubemeet_id from public.cubemeet_participants p where p.profile_id = (select auth.uid())
  union
  select f.cubemeet_id from public.cubemeet_ownership_offers f
  where f.to_user_id = (select auth.uid()) and f.status = 'pending'
  union
  select l.cubemeet_id from public.link_access l
  where l.profile_id = (select auth.uid()) and l.cubemeet_id is not null
$$;

-- For functions that pass by the policies. Not callable from the app.
create function public.cubemeet_private(p_is_private boolean, p_community_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_is_private or exists (
    select 1 from public.communities co
    where co.id = p_community_id and co.membership_type = 'private'
  )
$$;

create function public.can_open_community(p_community_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.communities c
    where c.id = p_community_id
      and (c.membership_type <> 'private' or c.id in (select public.my_private_community_ids()))
  )
$$;

-- The same rule as the policy on cubemeets, for published ones. Nobody signed in: only public ones.
create function public.can_open_cubemeet(p_cubemeet_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cubemeets c
    where c.id = p_cubemeet_id
      and c.status <> 'draft'
      and (
        not public.cubemeet_private(c.is_private, c.community_id)
        or c.id in (select public.my_cubemeet_ids())
        or c.community_id in (select public.my_private_community_ids())
      )
  )
$$;

revoke execute on function
  public.my_private_community_ids(), public.my_cubemeet_ids(),
  public.cubemeet_private(boolean, uuid), public.can_open_community(uuid),
  public.can_open_cubemeet(uuid)
from public, anon, authenticated;
grant execute on function public.my_private_community_ids(), public.my_cubemeet_ids()
to authenticated;

-- 3. The policies. Events, rounds, participants, solves and the rest look the Cubemeet up under
-- its own policy, so they follow.
drop policy communities_select_authenticated on public.communities;
create policy communities_select_authenticated on public.communities
  for select to authenticated
  using (membership_type <> 'private' or id in (select public.my_private_community_ids()));

drop policy community_members_select_authenticated on public.community_members;
create policy community_members_select_authenticated on public.community_members
  for select to authenticated
  using (community_id in (select c.id from public.communities c));

drop policy cubemeets_select_authenticated on public.cubemeets;
create policy cubemeets_select_authenticated on public.cubemeets
  for select to authenticated
  using (
    (status = 'draft' and creator_id = (select auth.uid()))
    or (
      status <> 'draft'
      and (
        id in (select public.my_cubemeet_ids())
        or community_id in (select public.my_private_community_ids())
        or (
          not is_private
          and (community_id is null or community_id in (select c.id from public.communities c))
        )
      )
    )
  );

-- 4. Functions that pass by the policies check for themselves.

-- Joining and counting.
CREATE OR REPLACE FUNCTION public.get_registration(p_cubemeet_id uuid)
 RETURNS TABLE(participant_count integer, capacity integer, deadline timestamp with time zone, is_registered boolean, my_registered_at timestamp with time zone, state text, can_manage boolean, manual_override text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_override text;
  v_deadline timestamptz;
  v_capacity integer;
  v_count integer;
  v_registered timestamptz;
  v_organizer boolean;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select c.status, c.registration_override, c.registration_deadline, c.registration_capacity
  into v_status, v_override, v_deadline, v_capacity
  from public.cubemeets c
  where c.id = p_cubemeet_id;

  if not found or v_status = 'draft' or not public.can_open_cubemeet(p_cubemeet_id) then
    raise exception 'cubemeet_not_found';
  end if;

  select count(*)::integer into v_count
  from public.cubemeet_participants p
  where p.cubemeet_id = p_cubemeet_id;

  select p.registered_at into v_registered
  from public.cubemeet_participants p
  where p.cubemeet_id = p_cubemeet_id and p.profile_id = v_user;

  v_organizer := exists (
    select 1 from public.cubemeet_organizers o
    where o.cubemeet_id = p_cubemeet_id and o.profile_id = v_user
  );

  return query
  select
    v_count,
    v_capacity,
    v_deadline,
    v_registered is not null,
    v_registered,
    public.cubemeet_registration_state(v_status, v_override, v_deadline, v_capacity, v_count),
    v_organizer and v_status in ('upcoming', 'ongoing'),
    v_override;
end;
$function$;

CREATE OR REPLACE FUNCTION public.cubemeet_going_count(p_cubemeet_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select count(*)::integer
  from public.cubemeet_participants p
  join public.cubemeets c on c.id = p.cubemeet_id
  where p.cubemeet_id = p_cubemeet_id
    and public.can_open_cubemeet(c.id)
$function$;

CREATE OR REPLACE FUNCTION public.register_for_cubemeet(p_cubemeet_id uuid, p_event_codes text[] DEFAULT '{}'::text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_override text;
  v_deadline timestamptz;
  v_capacity integer;
  v_count bigint;
  v_state text;
  v_codes text[] := coalesce(p_event_codes, '{}');
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, registration_override, registration_deadline, registration_capacity
  into v_status, v_override, v_deadline, v_capacity
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_status = 'draft' or not public.can_open_cubemeet(p_cubemeet_id) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status = 'concluded' then
    raise exception 'invalid_status';
  end if;

  if exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = v_user
  ) then
    raise exception 'already_registered';
  end if;

  select count(*) into v_count
  from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id;

  v_state := public.cubemeet_registration_state(v_status, v_override, v_deadline, v_capacity, v_count);

  if v_state = 'full' then
    raise exception 'registration_full';
  end if;
  if v_state <> 'open' then
    raise exception 'registration_closed';
  end if;

  if exists (
    select 1 from unnest(v_codes) as c(code)
    where not exists (
      select 1 from public.cubemeet_events e
      where e.cubemeet_id = p_cubemeet_id and e.event_code = c.code
    )
  ) then
    raise exception 'invalid_events';
  end if;

  -- An ended event with one round opens again for a latecomer; with more rounds it is too late.
  if exists (
    select 1 from public.cubemeet_events e
    where e.cubemeet_id = p_cubemeet_id and e.event_code = any (v_codes) and e.ended_at is not null
      and exists (
        select 1 from public.cubemeet_rounds l
        where l.cubemeet_id = e.cubemeet_id and l.event_code = e.event_code and l.round_number > 1
      )
  ) then
    raise exception 'event_ended';
  end if;

  insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (p_cubemeet_id, v_user);

  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  select distinct p_cubemeet_id, v_user, c.code
  from unnest(v_codes) as c(code);

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (v_user, 'cubemeets', 'registration_confirmed', null, p_cubemeet_id);
end;
$function$;

-- Solved scrambles of a completed round.
CREATE OR REPLACE FUNCTION public.list_attempt_scrambles(p_round_id uuid, p_profile_id uuid)
 RETURNS TABLE(attempt_number smallint, body text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with ctx as (
    select
      r.id,
      r.status,
      public.cubemeet_format_attempts(r.solve_format) as attempts,
      exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = r.cubemeet_id and o.profile_id = (select auth.uid())
      ) or exists (
        select 1 from public.cubemeet_participants p
        where p.cubemeet_id = r.cubemeet_id and p.profile_id = (select auth.uid())
      ) as member
    from public.cubemeet_rounds r
    join public.cubemeets c on c.id = r.cubemeet_id
    where r.id = p_round_id and r.status <> 'upcoming' and c.status not in ('draft', 'upcoming')
      and public.can_open_cubemeet(c.id)
  ),
  slots as (
    select
      x.*,
      a as slot,
      exists (
        select 1 from public.cubemeet_solves v
        where v.round_id = x.id and v.profile_id = p_profile_id and v.attempt_number = a
      ) as done
    from ctx x
    cross join lateral generate_series(1, x.attempts) a
  ),
  ordered as (
    select s.*, min(s.slot) filter (where not s.done) over () as next_slot
    from slots s
  )
  select s.slot::smallint, sc.body
  from ordered s
  cross join lateral (
    select q.body from public.scrambles q
    where q.round_id = s.id and q.attempt_number = s.slot and q.retired_at is null
      and (q.profile_id is null or q.profile_id = p_profile_id)
    order by q.profile_id nulls last
    limit 1
  ) sc
  where (s.member and (s.status = 'completed' or s.done or s.slot = s.next_slot))
    or (s.status = 'completed' and s.done)
  order by 1
$function$;

-- Whoever can open a private community joins right away.
CREATE OR REPLACE FUNCTION public.join_community(p_community_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_type text;
  v_status text;
  v_new text;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select membership_type into v_type
  from public.communities
  where id = p_community_id
  for share;

  if not found or not public.can_open_community(p_community_id) then
    raise exception 'community_not_found';
  end if;

  select status into v_status
  from public.community_members
  where community_id = p_community_id and user_id = v_user;

  if found then
    if v_status = 'member' then
      raise exception 'already_member';
    end if;
    raise exception 'already_requested';
  end if;

  v_new := case when v_type = 'approval' then 'pending' else 'member' end;

  begin
    insert into public.community_members (community_id, user_id, status)
    values (p_community_id, v_user, v_new);
  exception when unique_violation then
    raise exception 'already_requested';
  end;

  return v_new;
end;
$function$;

-- A private community is listed only for its owner, members and people who asked or were invited.
CREATE OR REPLACE FUNCTION public.list_communities(p_search text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, name text, membership_type text, member_count bigint, first_members text[], first_member_avatars text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_search text := btrim(coalesce(p_search, ''));
  v_pattern text;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  if v_search <> '' then
    v_pattern := '%'
      || replace(replace(replace(v_search, '\', '\\'), '%', '\%'), '_', '\_')
      || '%';
  end if;

  return query
  select q.id, q.name, q.membership_type, q.member_count, q.first_members, q.first_member_avatars
  from (
  select
    c.id,
    c.name,
    c.membership_type,
    (
      select count(*)
      from public.community_members cm
      where cm.community_id = c.id and cm.status = 'member'
    ) as member_count,
    coalesce(fm.names, array[]::text[]) as first_members,
    coalesce(fm.avatars, array[]::text[]) as first_member_avatars
  from public.communities c
  left join lateral (
    select
      array_agg(f.display_name::text order by f.is_owner desc, f.created_at, f.user_id) as names,
      array_agg(f.avatar_path::text order by f.is_owner desc, f.created_at, f.user_id) as avatars
    from (
      select
        p.display_name,
        p.avatar_path,
        m.created_at,
        m.user_id,
        (m.user_id = c.owner_id) as is_owner
      from public.community_members m
      join public.profiles p on p.id = m.user_id
      where m.community_id = c.id
        and m.status = 'member'
        and p.deleted_at is null
      order by (m.user_id = c.owner_id) desc, m.created_at, m.user_id
      limit 2
    ) f
  ) fm on true
  where (v_pattern is null or c.name ilike v_pattern)
    and (
      c.membership_type <> 'private'
      or c.owner_id = v_user
      or exists (
        select 1 from public.community_members mine
        where mine.community_id = c.id and mine.user_id = v_user
      )
      or exists (
        select 1 from public.community_invitations i
        where i.community_id = c.id and i.invitee_id = v_user and i.status = 'pending'
      )
    )
  ) q
  order by lower(q.name), q.id;
end;
$function$;

-- Visitors find public ones only.
CREATE OR REPLACE FUNCTION public.list_public_cubemeets(p_status text DEFAULT NULL::text, p_search text DEFAULT NULL::text, p_limit integer DEFAULT 21, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, name text, status text, location_type text, venue text, address text, start_date date, start_time time without time zone, end_date date, end_time time without time zone, time_zone text, event_codes text[], event_names text[], joining_open boolean, kind text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    and not public.cubemeet_private(c.is_private, c.community_id)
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
$function$;

CREATE OR REPLACE FUNCTION public.get_public_cubemeet(p_cubemeet_id uuid)
 RETURNS TABLE(id uuid, name text, status text, description text, location_type text, venue text, address text, start_date date, start_time time without time zone, end_date date, end_time time without time zone, time_zone text, event_codes text[], event_names text[], live_rounds jsonb, joining_open boolean, kind text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    and not public.cubemeet_private(c.is_private, c.community_id)
$function$;

-- 5. The switch.

drop function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
  text, uuid, jsonb, text
);

-- p_private is the own switch; without it nothing changes, so an older app keeps working.
CREATE FUNCTION public.save_cubemeet_plan(p_id uuid, p_publish boolean, p_draft_step smallint, p_name text, p_description text, p_location_type text, p_venue text, p_address text, p_instructions text, p_platform text, p_link text, p_start_date date, p_start_time time without time zone, p_end_date date, p_end_time time without time zone, p_time_zone text, p_community_id uuid, p_events jsonb, p_kind text DEFAULT NULL::text, p_private boolean DEFAULT NULL::boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if p_private is not null then
    update public.cubemeets set is_private = p_private where id = v_id;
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
$function$;

drop function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid, text
);

CREATE FUNCTION public.update_cubemeet(p_id uuid, p_name text, p_description text, p_location_type text, p_venue text, p_address text, p_instructions text, p_platform text, p_link text, p_start_date date, p_start_time time without time zone, p_end_date date, p_end_time time without time zone, p_time_zone text, p_community_id uuid, p_kind text DEFAULT NULL::text, p_private boolean DEFAULT NULL::boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      is_private = coalesce(p_private, is_private),
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$function$;

revoke execute on function
  public.save_cubemeet_plan(
    uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
    text, uuid, jsonb, text, boolean
  ),
  public.update_cubemeet(
    uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid, text,
    boolean
  )
from public, anon;
grant execute on function
  public.save_cubemeet_plan(
    uuid, boolean, smallint, text, text, text, text, text, text, text, text, date, time, date, time,
    text, uuid, jsonb, text, boolean
  ),
  public.update_cubemeet(
    uuid, text, text, text, text, text, text, text, text, date, time, date, time, text, uuid, text,
    boolean
  )
to authenticated;

-- 6. The list and Home say it, for the lock. They run under the policies: a community that can't be
-- read is a private one.
drop function public.list_cubemeets(text, text, integer, integer, boolean, uuid);
drop function public.list_home_cubemeets(integer, integer);

CREATE FUNCTION public.list_cubemeets(p_status text DEFAULT NULL::text, p_search text DEFAULT NULL::text, p_limit integer DEFAULT 21, p_offset integer DEFAULT 0, p_mine boolean DEFAULT false, p_community_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, name text, status text, location_type text, venue text, address text, start_date date, start_time time without time zone, end_date date, end_time time without time zone, time_zone text, community_id uuid, community_name text, event_codes text[], event_names text[], event_count integer, going_count integer, capacity integer, is_registered boolean, is_organizer boolean, joining text, kind text, is_private boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
    c.kind,
    c.is_private or (c.community_id is not null and co.membership_type is distinct from 'open'
      and co.membership_type is distinct from 'approval')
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
$function$;

CREATE FUNCTION public.list_home_cubemeets(p_live integer DEFAULT 8, p_faces integer DEFAULT 17)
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

revoke execute on function
  public.list_cubemeets(text, text, integer, integer, boolean, uuid),
  public.list_home_cubemeets(integer, integer)
from public, anon;
grant execute on function
  public.list_cubemeets(text, text, integer, integer, boolean, uuid),
  public.list_home_cubemeets(integer, integer)
to authenticated;

-- 7. Records and results count private Cubemeets too, the same for everyone who looks. So these
-- functions pass by the policies now; the one that returns everything can't be called from the app.
revoke execute on function public.list_concluded_results(uuid, uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.list_personal_records(p_profile_id uuid)
 RETURNS TABLE(event_code text, record_type text, value_cs integer, cubemeet_id uuid, cubemeet_name text, round_id uuid, round_number smallint, achieved_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with v as (
    select res.*, k.record_type, k.value_cs
    from public.list_concluded_results(p_profile_id, null) res
    cross join lateral (
      values ('single', res.single_cs), ('average', res.average_cs)
    ) as k(record_type, value_cs)
    where p_profile_id is not null and (select auth.uid()) is not null
      and k.value_cs is not null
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
$function$;

-- Every record of a community, without asking who looks. Not callable from the app.
CREATE FUNCTION public.community_record_holders(p_community_id uuid)
 RETURNS TABLE(event_code text, record_type text, value_cs integer, profile_id uuid, display_name text, username text, avatar_path text, cubemeet_id uuid, cubemeet_name text, round_id uuid, round_number smallint, achieved_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

revoke execute on function public.community_record_holders(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.list_community_records(p_community_id uuid)
 RETURNS TABLE(event_code text, record_type text, value_cs integer, profile_id uuid, display_name text, username text, avatar_path text, cubemeet_id uuid, cubemeet_name text, round_id uuid, round_number smallint, achieved_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select r.*
  from public.community_record_holders(p_community_id) r
  where (select auth.uid()) is not null and public.can_open_community(p_community_id)
$function$;

CREATE OR REPLACE FUNCTION public.list_profile_community_records(p_profile_id uuid)
 RETURNS TABLE(community_id uuid, community_name text, event_code text, record_type text, value_cs integer, cubemeet_id uuid, cubemeet_name text, round_id uuid, round_number smallint, achieved_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with mine as (
    select distinct res.community_id
    from public.list_concluded_results(p_profile_id, null) res
    where p_profile_id is not null and (select auth.uid()) is not null
      and res.community_id is not null
  )
  select
    m.community_id, co.name, cr.event_code, cr.record_type, cr.value_cs, cr.cubemeet_id,
    cr.cubemeet_name, cr.round_id, cr.round_number, cr.achieved_at
  from mine m
  join public.communities co on co.id = m.community_id
  cross join lateral public.community_record_holders(m.community_id) cr
  join public.event_catalog ec on ec.code = cr.event_code
  where cr.profile_id = p_profile_id
  order by lower(co.name), ec.sort_order, (cr.record_type = 'average')
$function$;

CREATE OR REPLACE FUNCTION public.list_profile_results(p_profile_id uuid)
 RETURNS TABLE(event_code text, event_name text, cubemeet_id uuid, cubemeet_name text, start_date date, held_at timestamp with time zone, round_id uuid, round_number smallint, is_last_round boolean, solve_format text, place integer, single_cs integer, average_cs integer, average_kind text, attempts jsonb, single_pr_attempt smallint, average_pr boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      and (select auth.uid()) is not null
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
$function$;

CREATE OR REPLACE FUNCTION public.get_profile_statistics(p_profile_id uuid)
 RETURNS TABLE(cubemeets integer, events integer, rounds integer, completed_solves integer, community_records integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with mine as (
    select res.cubemeet_id, res.event_code, res.round_id, a.item
    from public.list_concluded_results(p_profile_id, null) res
    cross join lateral jsonb_array_elements(res.attempts) as a(item)
    where p_profile_id is not null
      and (select auth.uid()) is not null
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
$function$;

CREATE OR REPLACE FUNCTION public.list_round_records(p_round_id uuid)
 RETURNS TABLE(profile_id uuid, record_type text, attempt_number smallint, value_cs integer, mark text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with here as (
    select r.id, r.cubemeet_id, r.event_code, r.round_number, c.community_id, c.status,
      coalesce(c.starts_at, c.published_at) as held_at
    from public.cubemeet_rounds r
    join public.cubemeets c on c.id = r.cubemeet_id
    where r.id = p_round_id and c.kind = 'competitive'
      and (select auth.uid()) is not null and public.can_open_cubemeet(c.id)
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
$function$;

-- The finished Cubemeets on a profile. The place is null for people who can't open it.
create function public.list_profile_cubemeets(p_profile_id uuid)
returns table (
  id uuid, name text, kind text, is_private boolean, location_type text, venue text, address text,
  start_date date, start_time time, end_date date, end_time time, time_zone text,
  finished_at timestamptz, event_codes text[]
)
language sql
stable security definer
set search_path = ''
as $$
  select
    c.id, c.name, c.kind,
    public.cubemeet_private(c.is_private, c.community_id),
    case when see.it then c.location_type end,
    case when see.it then c.venue end,
    case when see.it then c.address end,
    c.start_date, c.start_time, c.end_date, c.end_time, c.time_zone,
    coalesce(c.finished_at, c.updated_at),
    coalesce(ev.codes, '{}'::text[])
  from public.cubemeet_participants p
  join public.cubemeets c on c.id = p.cubemeet_id
  cross join lateral (select public.can_open_cubemeet(c.id) as it) see
  left join lateral (
    select array_agg(e.code order by e.sort_order) as codes
    from public.cubemeet_event_registrations r
    join public.event_catalog e on e.code = r.event_code
    where r.cubemeet_id = c.id and r.profile_id = p.profile_id
  ) ev on true
  where p.profile_id = p_profile_id
    and c.status = 'concluded'
    and (select auth.uid()) is not null
$$;

-- 8. The private page: what someone without the link may read. Never the place.
create function public.get_private_cubemeet(p_cubemeet_id uuid)
returns table (
  id uuid, name text, kind text, status text, start_date date, start_time time, end_date date,
  end_time time, time_zone text, organizer_id uuid, organizer_name text, organizer_username text,
  organizer_avatar text
)
language sql
stable security definer
set search_path = ''
as $$
  select
    c.id, c.name, c.kind, c.status, c.start_date, c.start_time, c.end_date, c.end_time,
    c.time_zone, p.id, p.display_name, p.username, p.avatar_path
  from public.cubemeets c
  join public.profiles p on p.id = c.creator_id
  where c.id = p_cubemeet_id
    and c.status <> 'draft'
    and public.cubemeet_private(c.is_private, c.community_id)
    and (select auth.uid()) is not null
$$;

create function public.get_private_community(p_community_id uuid)
returns table (
  id uuid, name text, avatar_path text, owner_id uuid, owner_name text, owner_username text,
  owner_avatar text
)
language sql
stable security definer
set search_path = ''
as $$
  select c.id, c.name, c.avatar_path, p.id, p.display_name, p.username, p.avatar_path
  from public.communities c
  join public.profiles p on p.id = c.owner_id
  where c.id = p_community_id
    and c.membership_type = 'private'
    and (select auth.uid()) is not null
$$;

revoke execute on function
  public.list_profile_cubemeets(uuid), public.get_private_cubemeet(uuid),
  public.get_private_community(uuid)
from public, anon;
grant execute on function
  public.list_profile_cubemeets(uuid), public.get_private_cubemeet(uuid),
  public.get_private_community(uuid)
to authenticated;

-- 9. Leaving and removing.

-- Whoever withdraws from a private one may still look.
CREATE OR REPLACE FUNCTION public.withdraw_from_cubemeet(p_cubemeet_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status into v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status = 'concluded' then
    raise exception 'invalid_status';
  end if;

  delete from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id and profile_id = v_user;

  if not found then
    raise exception 'not_registered';
  end if;

  insert into public.link_access (profile_id, cubemeet_id)
  select v_user, c.id
  from public.cubemeets c
  where c.id = p_cubemeet_id and public.cubemeet_private(c.is_private, c.community_id)
  on conflict do nothing;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select o.profile_id, 'cubemeets', 'participant_withdrew', v_user, p_cubemeet_id
  from public.cubemeet_organizers o
  where o.cubemeet_id = p_cubemeet_id and o.profile_id <> v_user;
end;
$function$;

-- Whoever is removed or leaves a community needs the link again.
CREATE OR REPLACE FUNCTION public.remove_participant(p_cubemeet_id uuid, p_profile_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_creator uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, creator_id into v_status, v_creator
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = p_cubemeet_id and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if p_profile_id = v_creator then
    raise exception 'cannot_remove_creator';
  end if;

  if v_user <> v_creator
    and exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id
    ) then
    raise exception 'not_allowed';
  end if;

  delete from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id;

  if not found then
    raise exception 'not_a_participant';
  end if;

  delete from public.link_access
  where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select pr.id, 'cubemeets', 'removed_from_cubemeet', null, p_cubemeet_id
  from public.profiles pr
  where pr.id = p_profile_id and pr.deleted_at is null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.remove_organizer(p_cubemeet_id uuid, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if p_user_id = v_creator then
    raise exception 'cannot_remove_creator';
  end if;

  delete from public.cubemeet_organizers
  where cubemeet_id = p_cubemeet_id and profile_id = p_user_id;

  if not found then
    raise exception 'not_organizer';
  end if;

  delete from public.link_access
  where cubemeet_id = p_cubemeet_id and profile_id = p_user_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.leave_community(p_community_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner = v_user then
    raise exception 'owner_cannot_leave';
  end if;

  delete from public.community_members
  where community_id = p_community_id and user_id = v_user and status = 'member';

  if not found then
    raise exception 'not_a_member';
  end if;

  delete from public.link_access
  where community_id = p_community_id and profile_id = v_user;
end;
$function$;

CREATE OR REPLACE FUNCTION public.remove_community_member(p_community_id uuid, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for share;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;
  if p_user_id = v_owner then
    raise exception 'cannot_remove_owner';
  end if;

  delete from public.community_members
  where community_id = p_community_id and user_id = p_user_id and status = 'member';

  if not found then
    raise exception 'not_a_member';
  end if;

  delete from public.link_access
  where community_id = p_community_id and profile_id = p_user_id;
end;
$function$;

-- Finished Cubemeets of a private community stay private when it is deleted.
CREATE OR REPLACE FUNCTION public.delete_community(p_community_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  -- The lock also keeps new Cubemeets from joining the community while it is deleted.
  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;

  delete from public.cubemeets
  where community_id = p_community_id and status <> 'concluded';

  update public.cubemeets c
  set is_private = true
  from public.communities co
  where c.community_id = p_community_id and co.id = c.community_id
    and co.membership_type = 'private';

  delete from public.communities where id = p_community_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_account_data(p_user_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_avatar text;
  v_deleted timestamptz;
begin
  select avatar_path, deleted_at into v_avatar, v_deleted
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'account_not_found';
  end if;
  if v_deleted is not null then
    return null;
  end if;

  if exists (
    select 1 from public.cubemeets
    where creator_id = p_user_id and status in ('upcoming', 'ongoing')
  ) then
    raise exception 'owns_cubemeet';
  end if;

  -- Raises owns_community, which undoes everything.
  perform public.release_user_communities(p_user_id);
  perform public.release_user_social(p_user_id);

  delete from public.cubemeets where creator_id = p_user_id and status = 'draft';

  delete from public.cubemeet_round_overrides o
  using public.cubemeet_rounds r, public.cubemeets c
  where o.profile_id = p_user_id
    and r.id = o.round_id
    and c.id = r.cubemeet_id
    and c.status <> 'concluded';

  -- Cascades to event registrations, round entries and solves.
  delete from public.cubemeet_participants p
  using public.cubemeets c
  where p.profile_id = p_user_id and c.id = p.cubemeet_id and c.status <> 'concluded';

  delete from public.cubemeet_organizers o
  using public.cubemeets c
  where o.profile_id = p_user_id and c.id = o.cubemeet_id and c.status <> 'concluded';

  update public.cubemeet_ownership_offers
  set status = 'withdrawn', responded_at = now()
  where to_user_id = p_user_id and status = 'pending';

  delete from public.link_access where profile_id = p_user_id;

  update public.feedback set screenshot_paths = '{}' where profile_id = p_user_id;

  update public.profiles
  set username = null,
      display_name = 'Deleted User',
      bio = null,
      avatar_path = null,
      deleted_at = now()
  where id = p_user_id;

  return v_avatar;
end;
$function$;
