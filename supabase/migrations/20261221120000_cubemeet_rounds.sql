-- Phase 7 slice 7b: the rounds of an event (PRD 5.11, 7.1 to 7.3, 9.6). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9. Owner decisions (21 Dec 2026): only the LAST round of an event can be removed (the
-- numbers stay in order, nothing is renumbered); a round's status can change in ANY direction
-- (Upcoming, Ongoing, Completed), always by hand; the solve format is chosen when the round is
-- added and can be changed later. My choices (unconfirmed): nobody is notified in 7b (asked again
-- in 7c); a round's status may change while the Cubemeet is Upcoming or Ongoing (no link to the
-- Cubemeet's own status); no limit on the number of rounds; the event status shown with each round
-- (PRD 7.1) treats "some rounds Completed, the rest Upcoming, none Ongoing" as Ongoing, because the
-- PRD leaves that mix undefined.
-- Only a published Cubemeet that is Upcoming or Ongoing can change its rounds. Later phases must:
-- add the PRD 9.11 confirmation when the format changes after solves exist (Phase 8), delete a
-- round's solves when it is removed (Phase 8), cover qualification and advancement (Phase 9), end
-- an event and set the podium (slice 7d), and record changes in Activity History (Phase 10).
-- Removing an event or deleting a Cubemeet deletes its rounds (on delete cascade), so
-- remove_cubemeet_event and delete_cubemeet need no change for this table.

-- 1. The rounds. A round belongs to an event that is on the Cubemeet.
create table public.cubemeet_rounds (
  id uuid primary key default gen_random_uuid(),
  cubemeet_id uuid not null,
  event_code text not null,
  round_number smallint not null,
  solve_format text not null,
  status text not null default 'upcoming',
  created_at timestamptz not null default now(),
  constraint cubemeet_rounds_number_valid check (round_number >= 1),
  constraint cubemeet_rounds_format_valid
    check (solve_format in ('bo1', 'bo2', 'bo3', 'mo3', 'ao5')),
  constraint cubemeet_rounds_status_valid
    check (status in ('upcoming', 'ongoing', 'completed')),
  constraint cubemeet_rounds_number_unique unique (cubemeet_id, event_code, round_number),
  constraint cubemeet_rounds_event_fk
    foreign key (cubemeet_id, event_code)
    references public.cubemeet_events (cubemeet_id, event_code)
    on delete cascade
);

-- Security pattern (docs/ARCHITECTURE.md): visible to everyone who can read the Cubemeet (a draft
-- only to its creator); the subquery on cubemeets runs under the caller's own row security. Writes
-- only through the functions below.
alter table public.cubemeet_rounds enable row level security;

grant select on table public.cubemeet_rounds to authenticated;

create policy "cubemeet_rounds_select_authenticated"
  on public.cubemeet_rounds
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 2. The rounds of a Cubemeet: events in catalog order, rounds in number order, each with the
-- derived status of its event (PRD 7.1). Under the caller's own rights (a Cubemeet the caller
-- cannot read has no rows). An event with no rounds has no row (its status is Upcoming).
create function public.list_cubemeet_rounds(p_cubemeet_id uuid)
returns table (
  round_id uuid,
  event_code text,
  round_number smallint,
  solve_format text,
  status text,
  event_status text
)
language sql
stable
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
    end
  from public.cubemeet_rounds r
  join public.event_catalog e on e.code = r.event_code
  where r.cubemeet_id = p_cubemeet_id
  window w as (partition by r.event_code)
  order by e.sort_order, r.round_number
$$;

revoke execute on function public.list_cubemeet_rounds(uuid) from public, anon;
grant execute on function public.list_cubemeet_rounds(uuid) to authenticated;

-- 3. Add a round. The creator and organizers of an Upcoming or Ongoing Cubemeet. The new round gets
-- the next number of its event and starts Upcoming. Errors: not_signed_in; cubemeet_not_found
-- (missing Cubemeet, a draft, or a caller who is not the creator or an organizer); invalid_status
-- (not Upcoming or Ongoing); invalid_format (not one of bo1, bo2, bo3, mo3, ao5); event_not_found
-- (the Cubemeet does not have that event). Returns the id of the new round.
create function public.add_round(p_cubemeet_id uuid, p_event_code text, p_solve_format text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_next smallint;
  v_id uuid;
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

  if p_solve_format is null or p_solve_format not in ('bo1', 'bo2', 'bo3', 'mo3', 'ao5') then
    raise exception 'invalid_format';
  end if;

  if p_event_code is null
    or not exists (
      select 1 from public.cubemeet_events
      where cubemeet_id = p_cubemeet_id and event_code = p_event_code
    ) then
    raise exception 'event_not_found';
  end if;

  select coalesce(max(round_number), 0) + 1 into v_next
  from public.cubemeet_rounds
  where cubemeet_id = p_cubemeet_id and event_code = p_event_code;

  insert into public.cubemeet_rounds (cubemeet_id, event_code, round_number, solve_format)
  values (p_cubemeet_id, p_event_code, v_next, p_solve_format)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.add_round(uuid, text, text) from public, anon;
grant execute on function public.add_round(uuid, text, text) to authenticated;

-- 4. Change a round's solve format. Same callers as add_round. Errors: not_signed_in;
-- round_not_found; cubemeet_not_found; invalid_status; invalid_format. No solves exist before
-- Phase 8, so the PRD 9.11 confirmation and recalculation are added then.
create function public.change_round_format(p_round_id uuid, p_solve_format text)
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

  if p_solve_format is null or p_solve_format not in ('bo1', 'bo2', 'bo3', 'mo3', 'ao5') then
    raise exception 'invalid_format';
  end if;

  update public.cubemeet_rounds
  set solve_format = p_solve_format
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;
end;
$$;

revoke execute on function public.change_round_format(uuid, text) from public, anon;
grant execute on function public.change_round_format(uuid, text) to authenticated;

-- 5. Set a round's status by hand, in any direction. Same callers as add_round. Errors:
-- not_signed_in; round_not_found; cubemeet_not_found; invalid_status (the Cubemeet is not Upcoming
-- or Ongoing); invalid_round_status (not upcoming, ongoing or completed).
create function public.set_round_status(p_round_id uuid, p_status text)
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

  update public.cubemeet_rounds
  set status = p_status
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;
end;
$$;

revoke execute on function public.set_round_status(uuid, text) from public, anon;
grant execute on function public.set_round_status(uuid, text) to authenticated;

-- 6. Remove a round. Same callers as add_round. Only the LAST round of its event can be removed
-- (owner decision, 21 Dec 2026), so the numbers never need renumbering. Errors: not_signed_in;
-- round_not_found; cubemeet_not_found; invalid_status; not_last_round.
create function public.remove_round(p_round_id uuid)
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
end;
$$;

revoke execute on function public.remove_round(uuid) from public, anon;
grant execute on function public.remove_round(uuid) to authenticated;
