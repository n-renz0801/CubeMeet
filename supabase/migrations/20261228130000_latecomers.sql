-- D6: a latecomer opens a finished Round 1 again (owner, 27 Dec 2026).
-- * Someone who joins an event is put into Round 1 until the next round has started. Before, a
--   Completed Round 1 left them out.
-- * Anyone who comes into a Completed round without times makes it live again, also when an
--   organizer adds them by hand, unless the next round has started.
-- * This also opens an ended event with one round (the other half of D2). An ended event with more
--   rounds still can't be joined, and no ended event can be dropped.

CREATE OR REPLACE FUNCTION public.cubemeet_registration_round_one()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
  select r.id, new.profile_id, new.cubemeet_id, new.event_code
  from public.cubemeet_rounds r
  where r.cubemeet_id = new.cubemeet_id
    and r.event_code = new.event_code
    and r.round_number = 1
    and not exists (
      select 1 from public.cubemeet_rounds l
      where l.cubemeet_id = r.cubemeet_id
        and l.event_code = r.event_code
        and l.round_number > 1
        and l.status <> 'upcoming'
    )
  on conflict do nothing;
  return new;
end;
$function$
;

create function public.cubemeet_round_entries_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round uuid;
begin
  for v_round in
    select distinct round_id from changed order by round_id
  loop
    perform public.cubemeet_revive_round(v_round);
  end loop;
  return null;
end;
$$;

create trigger cubemeet_round_entries_added
after insert on public.cubemeet_round_entries
referencing new table as changed
for each statement execute function public.cubemeet_round_entries_added();

revoke execute on function public.cubemeet_round_entries_added() from public, anon, authenticated;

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

  if not found or v_status = 'draft' then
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
$function$
;

CREATE OR REPLACE FUNCTION public.set_my_events(p_cubemeet_id uuid, p_event_codes text[])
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
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, registration_override, registration_deadline
  into v_status, v_override, v_deadline
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status = 'concluded' then
    raise exception 'invalid_status';
  end if;

  if not exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = v_user
  ) then
    raise exception 'not_registered';
  end if;

  if public.cubemeet_registration_state(v_status, v_override, v_deadline, null, 0) <> 'open' then
    raise exception 'registration_closed';
  end if;

  if p_event_codes is null
    or exists (
      select 1 from unnest(p_event_codes) as c(code)
      where not exists (
        select 1 from public.cubemeet_events e
        where e.cubemeet_id = p_cubemeet_id and e.event_code = c.code
      )
    ) then
    raise exception 'invalid_events';
  end if;

  -- An ended event cannot be dropped. It can be joined only while it has one round, which then
  -- opens it again.
  if exists (
    select 1 from public.cubemeet_events e
    where e.cubemeet_id = p_cubemeet_id
      and e.ended_at is not null
      and (e.event_code = any (p_event_codes)) <> exists (
        select 1 from public.cubemeet_event_registrations r
        where r.cubemeet_id = p_cubemeet_id
          and r.profile_id = v_user
          and r.event_code = e.event_code
      )
      and (
        not (e.event_code = any (p_event_codes))
        or exists (
          select 1 from public.cubemeet_rounds l
          where l.cubemeet_id = e.cubemeet_id
            and l.event_code = e.event_code
            and l.round_number > 1
        )
      )
  ) then
    raise exception 'event_ended';
  end if;

  with dropped as (
    delete from public.cubemeet_event_registrations r
    where r.cubemeet_id = p_cubemeet_id
      and r.profile_id = v_user
      and not (r.event_code = any (p_event_codes))
    returning r.event_code
  )
  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select o.profile_id, 'cubemeets', 'event_withdrew', v_user, p_cubemeet_id, d.event_code
  from dropped d
  cross join public.cubemeet_organizers o
  where o.cubemeet_id = p_cubemeet_id and o.profile_id <> v_user;

  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  select distinct p_cubemeet_id, v_user, c.code
  from unnest(p_event_codes) as c(code)
  on conflict do nothing;
end;
$function$
;
