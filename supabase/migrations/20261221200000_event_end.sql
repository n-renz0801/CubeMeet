-- Phase 7 slice 7d: End Event and reopen (PRD 7.4). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9. Owner decisions (21 Dec 2026): the podium waits for solves (Phase 8); an event can be
-- ended only when it has rounds and all of them are Completed; while ended its rounds are locked and
-- nobody can newly join or drop it; only the people registered for it are notified. Withdrawing,
-- being removed and removing the whole event still work. Activity History (Phase 10) records it.

-- 1. When the event was ended (null: not ended).
alter table public.cubemeet_events add column ended_at timestamptz;

-- 2. Two new notification types (event_code set, no actor).
alter table public.notifications drop constraint notifications_type_valid;

alter table public.notifications
  add constraint notifications_type_valid check (
    type in (
      'friend_request_received',
      'friend_request_accepted',
      'community_invitation_received',
      'community_transfer_received',
      'organizer_appointed',
      'ownership_offer_received',
      'ownership_offer_accepted',
      'ownership_offer_declined',
      'registration_confirmed',
      'participant_withdrew',
      'registration_deadline_changed',
      'removed_from_cubemeet',
      'event_withdrew',
      'event_removed',
      'removed_from_event',
      'event_ended',
      'event_reopened'
    )
  );

-- 3. The rounds of an ended event cannot be added, changed or removed. A trigger covers every
-- function that writes rounds, now and later. When the event or the Cubemeet itself is deleted, the
-- event row is already gone as the cascade reaches the rounds, so that still works.
create function public.cubemeet_rounds_block_ended()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cubemeet uuid;
  v_event text;
begin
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
$$;

revoke execute on function public.cubemeet_rounds_block_ended() from public, anon, authenticated;

create trigger cubemeet_rounds_block_ended
  before insert or update or delete on public.cubemeet_rounds
  for each row execute function public.cubemeet_rounds_block_ended();

-- 4. End and reopen. The creator and organizers of an Upcoming or Ongoing Cubemeet. Errors:
-- not_signed_in; cubemeet_not_found; invalid_status; event_not_found; then for end_event
-- already_ended, no_rounds, rounds_not_completed; for reopen_event event_not_ended. The people
-- registered for the event are notified, except the caller.
create function public.end_event(p_cubemeet_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_ended timestamptz;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status into v_status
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

  select ended_at into v_ended
  from public.cubemeet_events
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  if not found then
    raise exception 'event_not_found';
  end if;

  if v_ended is not null then
    raise exception 'already_ended';
  end if;

  if not exists (
    select 1 from public.cubemeet_rounds
    where cubemeet_id = p_cubemeet_id and event_code = p_code
  ) then
    raise exception 'no_rounds';
  end if;

  if exists (
    select 1 from public.cubemeet_rounds
    where cubemeet_id = p_cubemeet_id and event_code = p_code and status <> 'completed'
  ) then
    raise exception 'rounds_not_completed';
  end if;

  update public.cubemeet_events
  set ended_at = now()
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select r.profile_id, 'cubemeets', 'event_ended', null, p_cubemeet_id, p_code
  from public.cubemeet_event_registrations r
  join public.profiles pr on pr.id = r.profile_id and pr.deleted_at is null
  where r.cubemeet_id = p_cubemeet_id and r.event_code = p_code and r.profile_id <> v_user;
end;
$$;

revoke execute on function public.end_event(uuid, text) from public, anon;
grant execute on function public.end_event(uuid, text) to authenticated;

create function public.reopen_event(p_cubemeet_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_ended timestamptz;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status into v_status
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

  select ended_at into v_ended
  from public.cubemeet_events
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  if not found then
    raise exception 'event_not_found';
  end if;

  if v_ended is null then
    raise exception 'event_not_ended';
  end if;

  update public.cubemeet_events
  set ended_at = null
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select r.profile_id, 'cubemeets', 'event_reopened', null, p_cubemeet_id, p_code
  from public.cubemeet_event_registrations r
  join public.profiles pr on pr.id = r.profile_id and pr.deleted_at is null
  where r.cubemeet_id = p_cubemeet_id and r.event_code = p_code and r.profile_id <> v_user;
end;
$$;

revoke execute on function public.reopen_event(uuid, text) from public, anon;
grant execute on function public.reopen_event(uuid, text) to authenticated;

-- 5. The event list now says which events are ended. The return type changes, so it is dropped and
-- created again; everything else is unchanged.
drop function public.list_cubemeet_events(uuid);

create function public.list_cubemeet_events(p_cubemeet_id uuid)
returns table (code text, name text, sort_order smallint, is_active boolean, is_ended boolean)
language sql
stable
set search_path = ''
as $$
  select e.code, e.name, e.sort_order, e.is_active, ce.ended_at is not null
  from public.cubemeet_events ce
  join public.event_catalog e on e.code = ce.event_code
  where ce.cubemeet_id = p_cubemeet_id
  order by e.sort_order
$$;

revoke execute on function public.list_cubemeet_events(uuid) from public, anon;
grant execute on function public.list_cubemeet_events(uuid) to authenticated;

-- 6. Registering and changing my events now refuse to join or drop an ended event (event_ended).
-- Everything else is as in 20261221160000.
create or replace function public.register_for_cubemeet(
  p_cubemeet_id uuid,
  p_event_codes text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

  if exists (
    select 1 from public.cubemeet_events e
    where e.cubemeet_id = p_cubemeet_id and e.event_code = any (v_codes) and e.ended_at is not null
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
$$;

create or replace function public.set_my_events(p_cubemeet_id uuid, p_event_codes text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

  -- An ended event may be neither joined nor dropped: in the new list exactly if already entered.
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
$$;
