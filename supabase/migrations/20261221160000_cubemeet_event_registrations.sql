-- Phase 7 slice 7c part 1: event registration (PRD 6.4, 6.5, 6.7). Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9. Owner decisions (21 Dec 2026): events are picked
-- while registering and picking none is allowed; a full Cubemeet does not stop registered people
-- from changing their events (closed by hand or a passed deadline does); removing an event notifies
-- only the people registered for it; removing a round notifies nobody.
-- Later phases must extend set_my_events and remove_cubemeet_event to delete the event's round
-- assignments and solves.

-- 1. The events each participant entered. Withdrawing, being removed, removing the event and
-- deleting the Cubemeet all clear the rows through the two cascades.
create table public.cubemeet_event_registrations (
  cubemeet_id uuid not null,
  profile_id uuid not null,
  event_code text not null,
  registered_at timestamptz not null default now(),
  primary key (cubemeet_id, profile_id, event_code),
  foreign key (cubemeet_id, profile_id)
    references public.cubemeet_participants (cubemeet_id, profile_id) on delete cascade,
  foreign key (cubemeet_id, event_code)
    references public.cubemeet_events (cubemeet_id, event_code) on delete cascade
);

create index cubemeet_event_registrations_event_idx
  on public.cubemeet_event_registrations (cubemeet_id, event_code);

alter table public.cubemeet_event_registrations enable row level security;

grant select on table public.cubemeet_event_registrations to authenticated;

create policy "cubemeet_event_registrations_select_authenticated"
  on public.cubemeet_event_registrations
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 2. Notifications can name an event; two new types.
alter table public.notifications
  add column event_code text references public.event_catalog (code);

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
      'event_removed'
    )
  );

-- 3. Register, now with the chosen events. The old one-argument function is dropped so a call
-- without events is not ambiguous; such a call still works through the default. invalid_events: a
-- code that is not one of this Cubemeet's events (nothing is saved then).
drop function public.register_for_cubemeet(uuid);

create function public.register_for_cubemeet(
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

  insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (p_cubemeet_id, v_user);

  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  select distinct p_cubemeet_id, v_user, c.code
  from unnest(v_codes) as c(code);

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (v_user, 'cubemeets', 'registration_confirmed', null, p_cubemeet_id);
end;
$$;

revoke execute on function public.register_for_cubemeet(uuid, text[]) from public, anon;
grant execute on function public.register_for_cubemeet(uuid, text[]) to authenticated;

-- 4. Replace my events with the given list (empty is allowed and keeps me registered). The lock is
-- checked without the capacity, because "full" would otherwise hide a passed deadline. Every
-- dropped event notifies each organizer except me.
create function public.set_my_events(p_cubemeet_id uuid, p_event_codes text[])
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

revoke execute on function public.set_my_events(uuid, text[]) from public, anon;
grant execute on function public.set_my_events(uuid, text[]) to authenticated;

-- 5. Removing an event now notifies the people registered for it (not the person removing it).
-- Everything else is unchanged.
create or replace function public.remove_cubemeet_event(p_cubemeet_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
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

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select r.profile_id, 'cubemeets', 'event_removed', null, p_cubemeet_id, r.event_code
  from public.cubemeet_event_registrations r
  join public.profiles pr on pr.id = r.profile_id and pr.deleted_at is null
  where r.cubemeet_id = p_cubemeet_id and r.event_code = p_code and r.profile_id <> v_user;

  delete from public.cubemeet_events
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  if not found then
    raise exception 'event_not_found';
  end if;
end;
$$;
