-- Phase 8 slice 8a: round entries and solves (PRD 8.3, 9.1, 9.2, 9.4, 9.5, 9.6, 9.8). Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9, bullet "Phase 8 plan and slice 8a rules".
-- Owner decisions (21 Dec 2026): only time-based events (no moves or points results yet);
-- penalties are None or +2 or DNF; everyone registered for an event joins round 1 automatically
-- (when the round is added, and when someone registers for the event later unless round 1 is
-- Completed); other rounds are filled by hand; any person registered for the Cubemeet may record,
-- edit and delete solves while a round is Ongoing; the creator and organizers may do so on any
-- round until the Cubemeet is concluded; only organizers mark DNS.
-- My choices (unconfirmed): a solve is saved by one function that also edits (attempts may be
-- filled in any order); a person who is not in the round has no solves (not_in_round); the solves
-- of an ended event are locked until it is reopened (event_ended); a participant cannot change or
-- delete a DNS solve; a DNF or DNS stores no time; a time is 0.01 s to under 24 hours; no
-- notifications yet (corrections, entry changes and resets are notified in later slices).
-- Removing a person from an event, withdrawing, removal from the Cubemeet, removing a round or an
-- event and deleting the Cubemeet all delete the entries and solves through the cascades below, so
-- set_my_events, remove_participant_event, withdraw_from_cubemeet, remove_participant,
-- remove_round, remove_cubemeet_event and delete_cubemeet need no change.
-- Later: the PRD 9.11 confirmation for a format change after solves exist, resets, reopen rules
-- and notifications (8d), results and ranking calculation (8b), Activity History (Phase 10).

-- 1. Best of 5 (the WCA format of 3x3 Blindfolded). One helper says how many attempts a format has.
alter table public.cubemeet_rounds drop constraint cubemeet_rounds_format_valid;

alter table public.cubemeet_rounds
  add constraint cubemeet_rounds_format_valid
  check (solve_format in ('bo1', 'bo2', 'bo3', 'bo5', 'mo3', 'ao5'));

create function public.cubemeet_format_attempts(p_format text)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select (
    case p_format
      when 'bo1' then 1
      when 'bo2' then 2
      when 'bo3' then 3
      when 'mo3' then 3
      when 'bo5' then 5
      when 'ao5' then 5
    end
  )::smallint
$$;

revoke execute on function public.cubemeet_format_attempts(text) from public, anon;
grant execute on function public.cubemeet_format_attempts(text) to authenticated;

-- add_round and change_round_format are replaced only to accept bo5; everything else is as in
-- 20261221120000.
create or replace function public.add_round(p_cubemeet_id uuid, p_event_code text, p_solve_format text)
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

  if public.cubemeet_format_attempts(p_solve_format) is null then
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

create or replace function public.change_round_format(p_round_id uuid, p_solve_format text)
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

  if public.cubemeet_format_attempts(p_solve_format) is null then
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

-- 2. Who is in which round. An entry needs the person's registration for the event (so withdrawing,
-- being removed or dropping the event deletes it) and the round (so removing the round or the event
-- deletes it). The Cubemeet id and event code are repeated so both links can be checked.
alter table public.cubemeet_rounds
  add constraint cubemeet_rounds_id_event_unique unique (id, cubemeet_id, event_code);

create table public.cubemeet_round_entries (
  round_id uuid not null,
  profile_id uuid not null,
  cubemeet_id uuid not null,
  event_code text not null,
  created_at timestamptz not null default now(),
  primary key (round_id, profile_id),
  foreign key (round_id, cubemeet_id, event_code)
    references public.cubemeet_rounds (id, cubemeet_id, event_code) on delete cascade,
  foreign key (cubemeet_id, profile_id, event_code)
    references public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
    on delete cascade
);

create index cubemeet_round_entries_registration_idx
  on public.cubemeet_round_entries (cubemeet_id, profile_id, event_code);

alter table public.cubemeet_round_entries enable row level security;

grant select on table public.cubemeet_round_entries to authenticated;

create policy "cubemeet_round_entries_select_authenticated"
  on public.cubemeet_round_entries
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 3. The solves. One row per attempt. A DNF or DNS has no time; a penalty belongs only to a time.
-- Removing the entry deletes the solves. A format change to fewer attempts keeps the extra rows
-- (PRD 9.11); a later format change to more attempts needs nothing here.
create table public.cubemeet_solves (
  round_id uuid not null,
  profile_id uuid not null,
  attempt_number smallint not null,
  result_kind text not null,
  centiseconds integer,
  penalty text not null default 'none',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (round_id, profile_id, attempt_number),
  foreign key (round_id, profile_id)
    references public.cubemeet_round_entries (round_id, profile_id) on delete cascade,
  constraint cubemeet_solves_attempt_valid check (attempt_number between 1 and 5),
  constraint cubemeet_solves_kind_valid check (result_kind in ('time', 'dnf', 'dns')),
  constraint cubemeet_solves_penalty_valid check (penalty in ('none', 'plus2')),
  constraint cubemeet_solves_shape_valid check (
    (result_kind = 'time' and centiseconds is not null and centiseconds between 1 and 8639999)
    or (result_kind in ('dnf', 'dns') and centiseconds is null and penalty = 'none')
  )
);

alter table public.cubemeet_solves enable row level security;

grant select on table public.cubemeet_solves to authenticated;

-- Visible to everyone who can read the round (PRD 9.8); the subquery runs under the caller's rights.
create policy "cubemeet_solves_select_authenticated"
  on public.cubemeet_solves
  for select
  to authenticated
  using (exists (select 1 from public.cubemeet_rounds r where r.id = round_id));

-- 4. Round 1 fills itself. When round 1 is added, everyone registered for the event joins; when
-- someone registers for the event later, they join round 1 unless it is Completed (PRD 8.3).
create function public.cubemeet_round_one_fill()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.round_number = 1 then
    insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
    select new.id, r.profile_id, r.cubemeet_id, r.event_code
    from public.cubemeet_event_registrations r
    where r.cubemeet_id = new.cubemeet_id and r.event_code = new.event_code
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.cubemeet_round_one_fill() from public, anon, authenticated;

create trigger cubemeet_round_one_fill
  after insert on public.cubemeet_rounds
  for each row execute function public.cubemeet_round_one_fill();

create function public.cubemeet_registration_round_one()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
  select r.id, new.profile_id, new.cubemeet_id, new.event_code
  from public.cubemeet_rounds r
  where r.cubemeet_id = new.cubemeet_id
    and r.event_code = new.event_code
    and r.round_number = 1
    and r.status <> 'completed'
  on conflict do nothing;
  return new;
end;
$$;

revoke execute on function public.cubemeet_registration_round_one()
  from public, anon, authenticated;

create trigger cubemeet_registration_round_one
  after insert on public.cubemeet_event_registrations
  for each row execute function public.cubemeet_registration_round_one();

-- Rounds that already exist get the same entries once (round 1 that is not Completed).
insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
select r.id, er.profile_id, er.cubemeet_id, er.event_code
from public.cubemeet_rounds r
join public.cubemeet_event_registrations er
  on er.cubemeet_id = r.cubemeet_id and er.event_code = r.event_code
where r.round_number = 1 and r.status <> 'completed'
on conflict do nothing;

-- 5. One check for every solve write. Returns true when the caller is the creator or an organizer.
-- Errors: not_signed_in; round_not_found; cubemeet_not_found (a draft, or a caller who is neither
-- registered nor an organizer); invalid_status (the Cubemeet is not Upcoming or Ongoing);
-- event_ended; round_not_open (a participant, and the round is not Ongoing); not_in_round.
-- Not callable by the app: only the functions below use it.
create function public.cubemeet_solve_access(p_round_id uuid, p_profile_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_round_status text;
  v_status text;
  v_org boolean;
  v_part boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code, status into v_cubemeet, v_event, v_round_status
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for share;

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  v_org := exists (
    select 1 from public.cubemeet_organizers
    where cubemeet_id = v_cubemeet and profile_id = v_user
  );
  v_part := exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = v_cubemeet and profile_id = v_user
  );

  if not v_org and not v_part then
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

  if not v_org and v_round_status <> 'ongoing' then
    raise exception 'round_not_open';
  end if;

  if not exists (
    select 1 from public.cubemeet_round_entries
    where round_id = p_round_id and profile_id = p_profile_id
  ) then
    raise exception 'not_in_round';
  end if;

  return v_org;
end;
$$;

revoke execute on function public.cubemeet_solve_access(uuid, uuid)
  from public, anon, authenticated;

-- 6. Record or edit one attempt. p_kind is time, dnf or dns; a time needs p_centiseconds (1 to
-- 8639999) and p_penalty none or plus2; for dnf and dns the time and penalty are ignored. Only
-- organizers set DNS and only organizers change a DNS. The first save keeps created_at; every save
-- updates updated_at. Extra errors: invalid_attempt (not 1 up to the format's attempts),
-- invalid_kind, invalid_time, invalid_penalty, not_allowed.
create function public.save_solve(
  p_round_id uuid,
  p_profile_id uuid,
  p_attempt integer,
  p_kind text,
  p_centiseconds integer default null,
  p_penalty text default 'none'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org boolean;
  v_format text;
  v_time integer := p_centiseconds;
  v_penalty text := p_penalty;
begin
  v_org := public.cubemeet_solve_access(p_round_id, p_profile_id);

  select solve_format into v_format
  from public.cubemeet_rounds
  where id = p_round_id;

  if p_attempt is null
    or p_attempt < 1
    or p_attempt > public.cubemeet_format_attempts(v_format) then
    raise exception 'invalid_attempt';
  end if;

  if p_kind is null or p_kind not in ('time', 'dnf', 'dns') then
    raise exception 'invalid_kind';
  end if;

  if not v_org and (
    p_kind = 'dns'
    or exists (
      select 1 from public.cubemeet_solves
      where round_id = p_round_id
        and profile_id = p_profile_id
        and attempt_number = p_attempt
        and result_kind = 'dns'
    )
  ) then
    raise exception 'not_allowed';
  end if;

  if p_kind = 'time' then
    if v_time is null or v_time < 1 or v_time > 8639999 then
      raise exception 'invalid_time';
    end if;
    if v_penalty is null or v_penalty not in ('none', 'plus2') then
      raise exception 'invalid_penalty';
    end if;
  else
    v_time := null;
    v_penalty := 'none';
  end if;

  insert into public.cubemeet_solves
    (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
  values (p_round_id, p_profile_id, p_attempt, p_kind, v_time, v_penalty)
  on conflict (round_id, profile_id, attempt_number) do update
  set result_kind = excluded.result_kind,
      centiseconds = excluded.centiseconds,
      penalty = excluded.penalty,
      updated_at = now();
end;
$$;

revoke execute on function public.save_solve(uuid, uuid, integer, text, integer, text)
  from public, anon;
grant execute on function public.save_solve(uuid, uuid, integer, text, integer, text)
  to authenticated;

-- 7. Delete one attempt. Same rights as save_solve; a participant cannot delete a DNS. Extra
-- errors: invalid_attempt, solve_not_found, not_allowed.
create function public.delete_solve(p_round_id uuid, p_profile_id uuid, p_attempt integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org boolean;
  v_kind text;
begin
  v_org := public.cubemeet_solve_access(p_round_id, p_profile_id);

  if p_attempt is null or p_attempt < 1 or p_attempt > 5 then
    raise exception 'invalid_attempt';
  end if;

  select result_kind into v_kind
  from public.cubemeet_solves
  where round_id = p_round_id and profile_id = p_profile_id and attempt_number = p_attempt;

  if not found then
    raise exception 'solve_not_found';
  end if;

  if v_kind = 'dns' and not v_org then
    raise exception 'not_allowed';
  end if;

  delete from public.cubemeet_solves
  where round_id = p_round_id and profile_id = p_profile_id and attempt_number = p_attempt;
end;
$$;

revoke execute on function public.delete_solve(uuid, uuid, integer) from public, anon;
grant execute on function public.delete_solve(uuid, uuid, integer) to authenticated;

-- 8. Put a person into a round by hand, or take them out (PRD 8.3). The creator and organizers of
-- an Upcoming or Ongoing Cubemeet, on a round of any status. The person must be registered for the
-- event. Taking someone out deletes their solves in that round for good; taking out a person who is
-- not in the round counts as done. Errors: not_signed_in; round_not_found; cubemeet_not_found
-- (a draft, or a caller who is not an organizer); invalid_status; event_ended;
-- not_registered_for_event (add only). No notification and no confirmation yet (later slice).
create function public.add_round_entry(p_round_id uuid, p_profile_id uuid)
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
    select 1 from public.cubemeet_event_registrations
    where cubemeet_id = v_cubemeet and profile_id = p_profile_id and event_code = v_event
  ) then
    raise exception 'not_registered_for_event';
  end if;

  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
  values (p_round_id, p_profile_id, v_cubemeet, v_event)
  on conflict do nothing;
end;
$$;

revoke execute on function public.add_round_entry(uuid, uuid) from public, anon;
grant execute on function public.add_round_entry(uuid, uuid) to authenticated;

create function public.remove_round_entry(p_round_id uuid, p_profile_id uuid)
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

  delete from public.cubemeet_round_entries
  where round_id = p_round_id and profile_id = p_profile_id;
end;
$$;

revoke execute on function public.remove_round_entry(uuid, uuid) from public, anon;
grant execute on function public.remove_round_entry(uuid, uuid) to authenticated;
