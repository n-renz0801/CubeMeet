-- Organizers can change everything in an ended event until the Cubemeet is finished (owner,
-- 28 Dec 2026): the format, who advances, the people in a round, the scrambles, the last round.
-- The new design has no "Reopen event" to press first. Starting, completing and reopening a round
-- by hand (set_round_status) still asks for it: only the old screens do that.
-- Someone added by hand to the last round opens the event again (cubemeet_revive_round).

-- Only a new round concerns the event now: it opens it again.
drop trigger cubemeet_rounds_block_ended on public.cubemeet_rounds;
drop function public.cubemeet_rounds_block_ended();

create function public.cubemeet_rounds_reopen_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.cubemeet_events
  set ended_at = null
  where cubemeet_id = new.cubemeet_id and event_code = new.event_code and ended_at is not null;
  return new;
end;
$$;

revoke execute on function public.cubemeet_rounds_reopen_event() from public, anon, authenticated;

create trigger cubemeet_rounds_reopen_event
before insert on public.cubemeet_rounds
for each row execute function public.cubemeet_rounds_reopen_event();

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

  if not exists (
    select 1 from public.cubemeet_event_registrations
    where cubemeet_id = v_cubemeet and profile_id = p_profile_id and event_code = v_event
  ) then
    raise exception 'not_registered_for_event';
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

  delete from public.cubemeet_round_entries
  where round_id = p_round_id and profile_id = p_profile_id;

  if found then
    perform public.cubemeet_record_override(p_round_id, p_profile_id, 'exclude');
  end if;
end;
$$;

create or replace function public.cubemeet_scramble_access(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
  from public.cubemeet_rounds where id = p_round_id;
  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status from public.cubemeets where id = v_cubemeet for update;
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
end;
$$;

create or replace function public.confirm_advancement(p_round_id uuid, p_profile_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_round public.cubemeet_rounds%rowtype;
  v_status text;
  v_next uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select * into v_round from public.cubemeet_rounds where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_round.cubemeet_id
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_round.cubemeet_id and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  -- Read again under the lock: the status may have just changed.
  select * into v_round from public.cubemeet_rounds where id = p_round_id;

  if v_round.status <> 'completed' then
    raise exception 'round_not_completed';
  end if;

  select id into v_next
  from public.cubemeet_rounds
  where cubemeet_id = v_round.cubemeet_id
    and event_code = v_round.event_code
    and round_number = v_round.round_number + 1;

  if not found then
    raise exception 'no_next_round';
  end if;

  if p_profile_ids is null or array_position(p_profile_ids, null) is not null then
    raise exception 'invalid_list';
  end if;

  if exists (
    select 1 from unnest(p_profile_ids) as picked(id)
    where not exists (
      select 1 from public.cubemeet_round_entries
      where round_id = p_round_id and profile_id = picked.id
    )
  ) then
    raise exception 'not_in_round';
  end if;

  delete from public.cubemeet_round_overrides o
  where o.round_id = p_round_id
    and exists (
      select 1 from public.cubemeet_round_entries e
      where e.round_id = p_round_id and e.profile_id = o.profile_id
    );

  insert into public.cubemeet_round_overrides (round_id, profile_id, kind)
  select p_round_id, a.profile_id,
    case when a.profile_id = any (p_profile_ids) then 'include' else 'exclude' end
  from public.list_round_advancement(p_round_id) a
  where a.qualifies <> (a.profile_id = any (p_profile_ids));

  -- New people first, then the ones who leave: the other way round, a live next round could
  -- finish by itself in between.
  -- Only people who were not in the next round yet come back from the insert and are notified.
  with added as (
    insert into public.cubemeet_round_entries
      (round_id, profile_id, cubemeet_id, event_code, source)
    select v_next, a.profile_id, v_round.cubemeet_id, v_round.event_code,
      case when a.qualifies then 'qualified' else 'manual' end
    from public.list_round_advancement(p_round_id) a
    where a.profile_id = any (p_profile_ids)
    on conflict do nothing
    returning profile_id
  )
  insert into public.notifications
    (user_id, category, type, actor_id, cubemeet_id, event_code, round_number)
  select added.profile_id, 'cubemeets', 'advanced_to_round', null,
    v_round.cubemeet_id, v_round.event_code, v_round.round_number + 1
  from added
  join public.profiles pr on pr.id = added.profile_id and pr.deleted_at is null
  where added.profile_id <> v_user;

  delete from public.cubemeet_round_entries n
  where n.round_id = v_next
    and not (n.profile_id = any (p_profile_ids))
    and exists (
      select 1 from public.cubemeet_round_entries e
      where e.round_id = p_round_id and e.profile_id = n.profile_id
    );

  update public.cubemeet_rounds
  set advancement_confirmed_at = now()
  where id = p_round_id;
end;
$$;

create or replace function public.remove_round(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

  -- Without a round there is nothing left that has ended.
  update public.cubemeet_events e
  set ended_at = null
  where e.cubemeet_id = v_cubemeet
    and e.event_code = v_event
    and e.ended_at is not null
    and not exists (
      select 1 from public.cubemeet_rounds r
      where r.cubemeet_id = v_cubemeet and r.event_code = v_event
    );
end;
$$;
