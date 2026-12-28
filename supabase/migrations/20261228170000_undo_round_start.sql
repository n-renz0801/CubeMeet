-- D4: a start can be undone while the round has no time (4.15). Whoever starts it again is asked
-- about a new first scramble, because someone may have seen the old one (4.16). The round remembers
-- the undo, so every organizer gets that question. The app then calls replace_round_scramble for
-- attempt 1 before the start; without a spare the phone makes one and add_round_scrambles saves it
-- as a spare first.

alter table public.cubemeet_rounds add column start_undone_at timestamptz;

create function public.cubemeet_rounds_remember_undo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.start_undone_at := case when new.status = 'upcoming' then now() end;
  return new;
end;
$$;

revoke execute on function public.cubemeet_rounds_remember_undo() from public, anon, authenticated;

create trigger cubemeet_rounds_remember_undo
before update on public.cubemeet_rounds
for each row when (old.status is distinct from new.status)
execute function public.cubemeet_rounds_remember_undo();

create function public.undo_round_start(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_round public.cubemeet_rounds%rowtype;
  v_status text;
  v_before uuid;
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

  if v_status <> 'ongoing' then
    raise exception 'invalid_status';
  end if;

  -- Read again under the lock: a time may have just been saved.
  select * into v_round from public.cubemeet_rounds where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  if v_round.status = 'upcoming' then
    raise exception 'round_not_started';
  end if;

  if v_round.status = 'completed'
    or exists (select 1 from public.cubemeet_solves where round_id = p_round_id) then
    raise exception 'round_has_times';
  end if;

  update public.cubemeet_rounds
  set status = 'upcoming'
  where id = p_round_id;

  -- The list opens again at the next start, with the same choices ticked.
  update public.cubemeet_rounds
  set advancement_confirmed_at = null,
      advancement_qualified = null
  where cubemeet_id = v_round.cubemeet_id
    and event_code = v_round.event_code
    and round_number = v_round.round_number - 1
  returning id into v_before;

  -- The start may have closed the round before it with someone not done: it is live again.
  if v_before is not null then
    perform public.cubemeet_revive_round(v_before);
  end if;
end;
$$;

revoke execute on function public.undo_round_start(uuid) from public, anon;
grant execute on function public.undo_round_start(uuid) to authenticated;

-- The same list with one more column.
drop function public.list_cubemeet_rounds(uuid);

create function public.list_cubemeet_rounds(p_cubemeet_id uuid)
returns TABLE(round_id uuid, event_code text, round_number smallint, solve_format text, status text, event_status text, qualify_method text, qualify_value smallint, advancement_confirmed_at timestamp with time zone, start_undone boolean)
language sql
 STABLE
set search_path = ''
as $$
  select
    r.id,
    r.event_code,
    r.round_number,
    r.solve_format,
    r.status,
    case
      when bool_and(r.status = 'completed') over w then 'completed'
      when bool_and(r.status = 'upcoming') over w then 'upcoming'
      else 'ongoing'
    end,
    r.qualify_method,
    r.qualify_value,
    r.advancement_confirmed_at,
    r.start_undone_at is not null
  from public.cubemeet_rounds r
  join public.event_catalog e on e.code = r.event_code
  where r.cubemeet_id = p_cubemeet_id
  window w as (partition by r.event_code)
  order by e.sort_order, r.round_number
$$;

revoke execute on function public.list_cubemeet_rounds(uuid) from public, anon;
grant execute on function public.list_cubemeet_rounds(uuid) to authenticated;
