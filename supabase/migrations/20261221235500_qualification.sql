-- Phase 9 slice 9a: qualification and advancement (PRD 8). Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9, bullet "Phase 9 plan". Owner approved (21 Dec 2026):
-- a round's rule (all, Top N, Top X%) decides who goes from it to the next round; people whose
-- attempts are only DNF or DNS, or whose results are incomplete, never qualify (WCA 9p4, PRD 8);
-- Top X% counts eligible people, rounds down, at least 1; ties at the cutoff all qualify; the WCA
-- 25% elimination minimum is not enforced; nothing moves until an organizer confirms; manual
-- inclusions and exclusions are kept apart; people newly advanced by a confirmation are notified.

-- 1. The rule of a round and when its advancement was last confirmed.
alter table public.cubemeet_rounds
  add column qualify_method text not null default 'all',
  add column qualify_value smallint,
  add column advancement_confirmed_at timestamptz,
  add constraint cubemeet_rounds_qualify_valid check (
    (qualify_method = 'all' and qualify_value is null)
    or (qualify_method = 'top_n' and qualify_value is not null and qualify_value between 1 and 999)
    or (qualify_method = 'top_percent' and qualify_value is not null
      and qualify_value between 1 and 100)
  );

-- 2. How a person got into a round.
alter table public.cubemeet_round_entries
  add column source text not null default 'automatic',
  add constraint cubemeet_round_entries_source_valid
    check (source in ('automatic', 'qualified', 'manual'));

-- 3. Manual overrides, stored on the round people advance FROM. Read-only for logged-in users.
create table public.cubemeet_round_overrides (
  round_id uuid not null references public.cubemeet_rounds (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now(),
  primary key (round_id, profile_id),
  constraint cubemeet_round_overrides_kind_valid check (kind in ('include', 'exclude'))
);

create index cubemeet_round_overrides_profile_idx
  on public.cubemeet_round_overrides (profile_id);

alter table public.cubemeet_round_overrides enable row level security;

grant select on table public.cubemeet_round_overrides to authenticated;

create policy "cubemeet_round_overrides_select_authenticated"
  on public.cubemeet_round_overrides
  for select
  to authenticated
  using (exists (select 1 from public.cubemeet_rounds r where r.id = round_id));

-- People already added to later rounds were added by hand: keep them.
update public.cubemeet_round_entries e
set source = 'manual'
from public.cubemeet_rounds r
where r.id = e.round_id and r.round_number > 1;

insert into public.cubemeet_round_overrides (round_id, profile_id, kind)
select prev.id, e.profile_id, 'include'
from public.cubemeet_round_entries e
join public.cubemeet_rounds cur on cur.id = e.round_id
join public.cubemeet_rounds prev
  on prev.cubemeet_id = cur.cubemeet_id
  and prev.event_code = cur.event_code
  and prev.round_number = cur.round_number - 1;

-- 4. Notification: "You advanced to Round N".
alter table public.notifications add column round_number smallint;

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
      'event_reopened',
      'advanced_to_round'
    )
  );

-- 5. A newly added next round has no confirmed advancement yet.
create function public.cubemeet_rounds_clear_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.cubemeet_rounds
  set advancement_confirmed_at = null
  where cubemeet_id = new.cubemeet_id
    and event_code = new.event_code
    and round_number = new.round_number - 1
    and advancement_confirmed_at is not null;
  return new;
end;
$$;

revoke execute on function public.cubemeet_rounds_clear_confirmation()
  from public, anon, authenticated;

create trigger cubemeet_rounds_clear_confirmation
  after insert on public.cubemeet_rounds
  for each row execute function public.cubemeet_rounds_clear_confirmation();

-- 6. Remember a manual add or removal on the round before. Round 1 has no round before.
create function public.cubemeet_record_override(p_round_id uuid, p_profile_id uuid, p_kind text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.cubemeet_round_overrides (round_id, profile_id, kind)
  select prev.id, p_profile_id, p_kind
  from public.cubemeet_rounds cur
  join public.cubemeet_rounds prev
    on prev.cubemeet_id = cur.cubemeet_id
    and prev.event_code = cur.event_code
    and prev.round_number = cur.round_number - 1
  where cur.id = p_round_id
  on conflict (round_id, profile_id) do update set kind = excluded.kind
$$;

revoke execute on function public.cubemeet_record_override(uuid, uuid, text)
  from public, anon, authenticated;

-- add_round_entry and remove_round_entry are replaced only to record overrides.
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  delete from public.cubemeet_round_entries
  where round_id = p_round_id and profile_id = p_profile_id;

  if found then
    perform public.cubemeet_record_override(p_round_id, p_profile_id, 'exclude');
  end if;
end;
$$;

-- 7. The rounds list also returns the rule and the confirmation time.
drop function public.list_cubemeet_rounds(uuid);

create function public.list_cubemeet_rounds(p_cubemeet_id uuid)
returns table (
  round_id uuid,
  event_code text,
  round_number smallint,
  solve_format text,
  status text,
  event_status text,
  qualify_method text,
  qualify_value smallint,
  advancement_confirmed_at timestamptz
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
    end,
    r.qualify_method,
    r.qualify_value,
    r.advancement_confirmed_at
  from public.cubemeet_rounds r
  join public.event_catalog e on e.code = r.event_code
  where r.cubemeet_id = p_cubemeet_id
  window w as (partition by r.event_code)
  order by e.sort_order, r.round_number
$$;

revoke execute on function public.list_cubemeet_rounds(uuid) from public, anon;
grant execute on function public.list_cubemeet_rounds(uuid) to authenticated;

-- 8. Who qualifies from a round, computed on read. One row per person in the round: qualifies (the
-- rule alone), override, suggested (rule plus overrides), whether they are in the next round and
-- how many solves they have there. Caller's rights.
create function public.list_round_advancement(p_round_id uuid)
returns table (
  profile_id uuid,
  qualifies boolean,
  override_kind text,
  suggested boolean,
  has_next boolean,
  in_next boolean,
  next_solves integer
)
language sql
stable
set search_path = ''
as $$
  with r as (
    select id, cubemeet_id, event_code, round_number, qualify_method, qualify_value
    from public.cubemeet_rounds
    where id = p_round_id
  ),
  nxt as (
    select n.id
    from public.cubemeet_rounds n
    join r
      on n.cubemeet_id = r.cubemeet_id
      and n.event_code = r.event_code
      and n.round_number = r.round_number + 1
  ),
  res as (
    select
      l.profile_id,
      l.result_rank,
      (l.result_rank is not null and l.single_cs is not null) as eligible,
      l.ordinality as position
    from public.list_round_results(p_round_id) with ordinality as l
  ),
  calc as (
    select
      res.profile_id,
      res.position,
      res.eligible and case r.qualify_method
        when 'all' then true
        when 'top_n' then res.result_rank <= r.qualify_value
        else res.result_rank <= greatest(
          1,
          (select count(*) from res x where x.eligible) * r.qualify_value / 100
        )
      end as qualifies
    from res
    cross join r
  )
  select
    c.profile_id,
    coalesce(c.qualifies, false),
    o.kind,
    case o.kind
      when 'include' then true
      when 'exclude' then false
      else coalesce(c.qualifies, false)
    end,
    exists (select 1 from nxt),
    exists (
      select 1 from public.cubemeet_round_entries e
      join nxt on nxt.id = e.round_id
      where e.profile_id = c.profile_id
    ),
    (
      select count(*)::integer from public.cubemeet_solves s
      join nxt on nxt.id = s.round_id
      where s.profile_id = c.profile_id
    )
  from calc c
  left join public.cubemeet_round_overrides o
    on o.round_id = p_round_id and o.profile_id = c.profile_id
  order by c.position
$$;

revoke execute on function public.list_round_advancement(uuid) from public, anon;
grant execute on function public.list_round_advancement(uuid) to authenticated;

-- 9. Set the rule. The creator and organizers of an Upcoming or Ongoing Cubemeet, on a round of any
-- status (the app asks to confirm once it has started). p_value is ignored for all. Errors:
-- not_signed_in; round_not_found; cubemeet_not_found; invalid_status; invalid_qualification;
-- event_ended (from the rounds trigger).
create function public.set_round_qualification(
  p_round_id uuid,
  p_method text,
  p_value integer default null
)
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

  if p_method is null
    or p_method not in ('all', 'top_n', 'top_percent')
    or (p_method = 'top_n' and (p_value is null or p_value not between 1 and 999))
    or (p_method = 'top_percent' and (p_value is null or p_value not between 1 and 100)) then
    raise exception 'invalid_qualification';
  end if;

  update public.cubemeet_rounds
  set qualify_method = p_method,
      qualify_value = case when p_method = 'all' then null else p_value end
  where id = p_round_id;
end;
$$;

revoke execute on function public.set_round_qualification(uuid, text, integer) from public, anon;
grant execute on function public.set_round_qualification(uuid, text, integer) to authenticated;

-- 10. Confirm who advances. p_profile_ids is the final list, taken from the people of this round
-- (it may be empty). Those people are added to or removed from the next round to match; removing
-- deletes their solves there for good. People in the next round who are not in this round (late
-- registrants added by hand) are left alone. Differences from the rule are stored as overrides.
-- Errors as above, plus event_ended, round_not_completed, no_next_round, invalid_list, not_in_round.
create function public.confirm_advancement(p_round_id uuid, p_profile_ids uuid[])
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

  delete from public.cubemeet_round_entries n
  where n.round_id = v_next
    and not (n.profile_id = any (p_profile_ids))
    and exists (
      select 1 from public.cubemeet_round_entries e
      where e.round_id = p_round_id and e.profile_id = n.profile_id
    );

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

  update public.cubemeet_rounds
  set advancement_confirmed_at = now()
  where id = p_round_id;
end;
$$;

revoke execute on function public.confirm_advancement(uuid, uuid[]) from public, anon;
grant execute on function public.confirm_advancement(uuid, uuid[]) to authenticated;
