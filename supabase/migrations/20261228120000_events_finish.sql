-- D2: events end by themselves (owner, 27 Dec 2026).
-- * An event ends when its last round is Completed, by itself or by hand, and also when the last
--   round is removed and the one before it is Completed already.
-- * Adding a round opens an ended event again, and so does a last round that is live again (D1).
-- * People in the event are told once that it ended. Correcting a time afterwards opens and ends it
--   without a second message; a new last round, or a reopening by hand, does lead to a new one.
--   Opening an event by itself notifies nobody.
-- End Event and Reopen by hand keep working.

create function public.cubemeet_finish_event(p_cubemeet_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_added timestamptz;
begin
  select max(created_at) into v_last_added
  from public.cubemeet_rounds
  where cubemeet_id = p_cubemeet_id and event_code = p_code
  having bool_and(status = 'completed');

  if v_last_added is null then
    return;
  end if;

  update public.cubemeet_events
  set ended_at = now()
  where cubemeet_id = p_cubemeet_id and event_code = p_code and ended_at is null;

  if not found then
    return;
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select r.profile_id, 'cubemeets', 'event_ended', null, p_cubemeet_id, p_code
  from public.cubemeet_event_registrations r
  join public.profiles pr on pr.id = r.profile_id and pr.deleted_at is null
  where r.cubemeet_id = p_cubemeet_id
    and r.event_code = p_code
    and r.profile_id is distinct from (select auth.uid())
    and not exists (
      select 1 from public.notifications n
      where n.user_id = r.profile_id
        and n.cubemeet_id = p_cubemeet_id
        and n.event_code = p_code
        and n.type = 'event_ended'
        and n.created_at >= v_last_added
        and not exists (
          select 1 from public.notifications m
          where m.user_id = n.user_id
            and m.cubemeet_id = n.cubemeet_id
            and m.event_code = n.event_code
            and m.type = 'event_reopened'
            and m.created_at >= n.created_at
        )
    );
end;
$$;

revoke execute on function public.cubemeet_finish_event(uuid, text) from public, anon, authenticated;

create or replace function public.cubemeet_finish_round(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.cubemeet_rounds%rowtype;
begin
  -- The lock makes two last times saved at once wait for each other: the second one sees both.
  select * into v_round
  from public.cubemeet_rounds
  where id = p_round_id
  for no key update;

  if not found
    or v_round.status <> 'ongoing'
    -- Neither the Cubemeet nor the event is there while it is being deleted.
    or not exists (
      select 1
      from public.cubemeets c
      join public.cubemeet_events e on e.cubemeet_id = c.id
      where c.id = v_round.cubemeet_id
        and c.status = 'ongoing'
        and e.event_code = v_round.event_code
    )
    or not public.cubemeet_round_done(p_round_id) then
    return;
  end if;

  update public.cubemeet_rounds
  set status = 'completed'
  where id = p_round_id;

  perform public.cubemeet_finish_event(v_round.cubemeet_id, v_round.event_code);
end;
$$;

create or replace function public.cubemeet_revive_round(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.cubemeet_rounds%rowtype;
begin
  select * into v_round
  from public.cubemeet_rounds
  where id = p_round_id
  for no key update;

  if not found
    or v_round.status <> 'completed'
    -- Neither the Cubemeet nor the event is there while it is being deleted.
    or not exists (
      select 1
      from public.cubemeets c
      join public.cubemeet_events e on e.cubemeet_id = c.id
      where c.id = v_round.cubemeet_id
        and c.status = 'ongoing'
        and e.event_code = v_round.event_code
    )
    or exists (
      select 1 from public.cubemeet_rounds
      where cubemeet_id = v_round.cubemeet_id
        and event_code = v_round.event_code
        and round_number > v_round.round_number
        and status <> 'upcoming'
    )
    or public.cubemeet_round_done(p_round_id) then
    return;
  end if;

  -- First the event: the rounds of an ended event are locked.
  update public.cubemeet_events
  set ended_at = null
  where cubemeet_id = v_round.cubemeet_id
    and event_code = v_round.event_code
    and ended_at is not null;

  update public.cubemeet_rounds
  set status = 'ongoing'
  where id = p_round_id;
end;
$$;

-- An ended event locks its rounds, but a new round opens it again.
CREATE OR REPLACE FUNCTION public.cubemeet_rounds_block_ended()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cubemeet uuid;
  v_event text;
begin
  if tg_op = 'INSERT' then
    update public.cubemeet_events
    set ended_at = null
    where cubemeet_id = new.cubemeet_id and event_code = new.event_code and ended_at is not null;
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_cubemeet := old.cubemeet_id;
    v_event := old.event_code;
  else
    v_cubemeet := new.cubemeet_id;
    v_event := new.event_code;
  end if;

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.set_round_status(p_round_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
  v_event text;
  v_number smallint;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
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

  if p_status is null or p_status not in ('upcoming', 'ongoing', 'completed') then
    raise exception 'invalid_round_status';
  end if;

  -- Read under the lock on the Cubemeet: another organizer may have just changed a round.
  select event_code, round_number into v_event, v_number
  from public.cubemeet_rounds
  where id = p_round_id;

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if p_status <> 'upcoming' then
    if v_status = 'upcoming' then
      raise exception 'cubemeet_not_started';
    end if;

    if exists (
      select 1 from public.cubemeet_rounds
      where cubemeet_id = v_cubemeet and event_code = v_event
        and round_number < v_number and status <> 'completed'
    ) then
      raise exception 'previous_round_not_completed';
    end if;
  end if;

  if p_status <> 'completed' and exists (
    select 1 from public.cubemeet_rounds
    where cubemeet_id = v_cubemeet and event_code = v_event
      and round_number > v_number and status <> 'upcoming'
  ) then
    raise exception 'next_round_started';
  end if;

  update public.cubemeet_rounds
  set status = p_status
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  if p_status = 'completed' then
    perform public.cubemeet_finish_event(v_cubemeet, v_event);
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.remove_round(p_round_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
  v_event text;
  v_number smallint;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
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

  select event_code, round_number into v_event, v_number
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  if v_number < (
    select max(round_number)
    from public.cubemeet_rounds
    where cubemeet_id = v_cubemeet and event_code = v_event
  ) then
    raise exception 'not_last_round';
  end if;

  delete from public.cubemeet_rounds
  where id = p_round_id;

  -- The round before it is the last one now, and may be Completed already.
  perform public.cubemeet_finish_event(v_cubemeet, v_event);
end;
$function$
;
