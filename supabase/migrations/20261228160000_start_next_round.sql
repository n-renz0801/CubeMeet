-- D3: the next round starts in one step (4.10, 4.13). start_next_round closes this round if someone
-- was not done, saves who advances and starts the next round. Everything is checked again with the
-- Cubemeet locked, because another organizer may have been faster.
-- The number of places is fixed by the rule (a tie adds one): taking someone out asks for someone
-- else. wrong_count also means that a result changed while the list was open.

-- Who had a place by the rule when the list was saved or kept. D7 compares it with today.
alter table public.cubemeet_rounds add column advancement_qualified uuid[];

-- Saves the list of a round and returns the next round. The callers check the rights and the status.
create function public.cubemeet_save_advancement(p_round_id uuid, p_profile_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.cubemeet_rounds%rowtype;
  v_next uuid;
begin
  select * into v_round from public.cubemeet_rounds where id = p_round_id;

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
  where added.profile_id is distinct from (select auth.uid());

  delete from public.cubemeet_round_entries n
  where n.round_id = v_next
    and not (n.profile_id = any (p_profile_ids))
    and exists (
      select 1 from public.cubemeet_round_entries e
      where e.round_id = p_round_id and e.profile_id = n.profile_id
    );

  update public.cubemeet_rounds
  set advancement_confirmed_at = now(),
      advancement_qualified = array(
        select a.profile_id from public.list_round_advancement(p_round_id) a where a.qualifies
      )
  where id = p_round_id;

  return v_next;
end;
$$;

revoke execute on function public.cubemeet_save_advancement(uuid, uuid[])
  from public, anon, authenticated;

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

  perform public.cubemeet_save_advancement(p_round_id, p_profile_ids);
end;
$$;

create function public.start_next_round(p_round_id uuid, p_profile_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_round public.cubemeet_rounds%rowtype;
  v_status text;
  v_next_status text;
  v_places integer;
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

  if v_status = 'upcoming' then
    raise exception 'cubemeet_not_started';
  end if;

  if v_status <> 'ongoing' then
    raise exception 'invalid_status';
  end if;

  -- Read again under the lock: the status may have just changed.
  select * into v_round from public.cubemeet_rounds where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  if v_round.status = 'upcoming' then
    raise exception 'round_not_started';
  end if;

  select status into v_next_status
  from public.cubemeet_rounds
  where cubemeet_id = v_round.cubemeet_id
    and event_code = v_round.event_code
    and round_number = v_round.round_number + 1;

  if not found then
    raise exception 'no_next_round';
  end if;

  if v_next_status <> 'upcoming' then
    raise exception 'next_round_started';
  end if;

  select count(*) filter (where qualifies) into v_places
  from public.list_round_advancement(p_round_id);

  if v_places = 0 then
    raise exception 'nobody_advances';
  end if;

  if (select count(distinct picked) from unnest(p_profile_ids) as picked) <> v_places then
    raise exception 'wrong_count';
  end if;

  update public.cubemeet_rounds
  set status = 'completed'
  where id = p_round_id and status <> 'completed';

  v_next := public.cubemeet_save_advancement(p_round_id, p_profile_ids);

  update public.cubemeet_rounds
  set status = 'ongoing'
  where id = v_next;
end;
$$;

revoke execute on function public.start_next_round(uuid, uuid[]) from public, anon;
grant execute on function public.start_next_round(uuid, uuid[]) to authenticated;
