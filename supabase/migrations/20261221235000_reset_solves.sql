-- Resetting solves (Phase 8 slice 8d, PRD 9.12). The creator and organizers of an Upcoming or
-- Ongoing Cubemeet delete ALL solves of one person in a round, or of a whole round. The people stay
-- in the round. Same checks and error codes as remove_round_entry. No notifications (owner
-- decision, session 79).

create function public.reset_person_solves(p_round_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code into v_cubemeet, v_event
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if not exists (
    select 1 from public.cubemeet_round_entries
    where round_id = p_round_id and profile_id = p_profile_id
  ) then
    raise exception 'not_in_round';
  end if;

  delete from public.cubemeet_solves
  where round_id = p_round_id and profile_id = p_profile_id;
end;
$$;

revoke execute on function public.reset_person_solves(uuid, uuid) from public, anon;
grant execute on function public.reset_person_solves(uuid, uuid) to authenticated;

create function public.reset_round_solves(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code into v_cubemeet, v_event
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  delete from public.cubemeet_solves where round_id = p_round_id;
end;
$$;

revoke execute on function public.reset_round_solves(uuid) from public, anon;
grant execute on function public.reset_round_solves(uuid) to authenticated;
