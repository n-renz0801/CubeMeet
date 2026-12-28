-- When everyone advances there is nobody to swap in, so an organizer may leave people out, for
-- example someone who went home (owner, 28 Dec 2026). At least one person goes on.
-- p_left_out names them: someone who got a result while the list was open is in neither list, and
-- wrong_count asks to load it again. With a Top N or Top % the number of places stays fixed.

drop function public.start_next_round(uuid, uuid[]);

create function public.start_next_round(
  p_round_id uuid, p_profile_ids uuid[], p_left_out uuid[] default '{}'
)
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
  v_picked integer;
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

  select count(distinct picked) into v_picked from unnest(p_profile_ids) as picked;

  if v_round.qualify_method = 'all' then
    if v_picked = 0 or v_picked > v_places or exists (
      select 1 from public.list_round_advancement(p_round_id) a
      where a.qualifies
        and (a.profile_id = any (p_profile_ids)) is not true
        and (a.profile_id = any (p_left_out)) is not true
    ) then
      raise exception 'wrong_count';
    end if;
  elsif v_picked <> v_places then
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

revoke execute on function public.start_next_round(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.start_next_round(uuid, uuid[], uuid[]) to authenticated;
