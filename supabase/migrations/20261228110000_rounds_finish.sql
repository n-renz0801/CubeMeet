-- D1: rounds finish by themselves (owner, 27 Dec 2026).
-- * A live round is Completed as soon as everyone in it has every attempt: with the last time, when
--   the last person who was not done leaves the round, or when the format gets shorter. Never with
--   nobody in it.
-- * A Completed round is live again when a time is deleted or reset, unless the next round has
--   started. Then it stays Completed and that average is blank.
-- Triggers do this in the transaction of the change itself, so no way of changing a time or a list
-- is missed. Correcting a time that is already there changes no status. Complete and Reopen by hand
-- keep working. Nobody is notified.

-- Everyone in the round has every attempt of its format, and there is someone in it.
create function public.cubemeet_round_done(p_round_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.cubemeet_round_entries where round_id = p_round_id)
    and not exists (
      select 1
      from public.cubemeet_rounds r
      join public.cubemeet_round_entries e on e.round_id = r.id
      where r.id = p_round_id
        and (
          select count(*) from public.cubemeet_solves s
          where s.round_id = e.round_id
            and s.profile_id = e.profile_id
            and s.attempt_number <= public.cubemeet_format_attempts(r.solve_format)
        ) < public.cubemeet_format_attempts(r.solve_format)
    )
$$;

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

  update public.cubemeet_rounds
  set status = 'ongoing'
  where id = p_round_id;
end;
$$;

create function public.cubemeet_solves_added()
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
    perform public.cubemeet_finish_round(v_round);
  end loop;
  return null;
end;
$$;

create trigger cubemeet_solves_added
after insert on public.cubemeet_solves
referencing new table as changed
for each statement execute function public.cubemeet_solves_added();

-- A solve that goes because its person left the round does not count as a deleted time.
create function public.cubemeet_solves_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round uuid;
begin
  for v_round in
    select distinct c.round_id
    from changed c
    join public.cubemeet_round_entries e
      on e.round_id = c.round_id and e.profile_id = c.profile_id
    order by c.round_id
  loop
    perform public.cubemeet_revive_round(v_round);
  end loop;
  return null;
end;
$$;

create trigger cubemeet_solves_deleted
after delete on public.cubemeet_solves
referencing old table as changed
for each statement execute function public.cubemeet_solves_deleted();

create function public.cubemeet_round_entries_deleted()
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
    perform public.cubemeet_finish_round(v_round);
  end loop;
  return null;
end;
$$;

create trigger cubemeet_round_entries_deleted
after delete on public.cubemeet_round_entries
referencing old table as changed
for each statement execute function public.cubemeet_round_entries_deleted();

revoke execute on function public.cubemeet_round_done(uuid) from public, anon, authenticated;
revoke execute on function public.cubemeet_finish_round(uuid) from public, anon, authenticated;
revoke execute on function public.cubemeet_revive_round(uuid) from public, anon, authenticated;
revoke execute on function public.cubemeet_solves_added() from public, anon, authenticated;
revoke execute on function public.cubemeet_solves_deleted() from public, anon, authenticated;
revoke execute on function public.cubemeet_round_entries_deleted() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.change_round_format(p_round_id uuid, p_solve_format text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  if public.cubemeet_format_attempts(p_solve_format) is null then
    raise exception 'invalid_format';
  end if;

  update public.cubemeet_rounds
  set solve_format = p_solve_format
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  -- With fewer attempts everyone may be done already.
  perform public.cubemeet_finish_round(p_round_id);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.confirm_advancement(p_round_id uuid, p_profile_ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_round.cubemeet_id
      and event_code = v_round.event_code
      and ended_at is not null
  ) then
    raise exception 'event_ended';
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
$function$
;
