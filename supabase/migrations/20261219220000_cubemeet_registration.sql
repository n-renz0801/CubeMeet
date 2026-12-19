-- Phase 6 slice 6a: registering for a whole Cubemeet (PRD 6.1 to 6.3, 6.5, 6.7). Event picking
-- (PRD 6.4) waits for Phase 7. Rules: docs/DECISIONS_AND_OPEN_ITEMS.md. Registration is automatic
-- (no approval queue). Withdrawing deletes the row, so registering again starts clean. Later phases
-- must extend withdraw_from_cubemeet to delete the person's event registrations, round assignments
-- and solves (PRD 6.5), and account deletion needs a cleanup helper for this table.

-- 1. Capacity, deadline and the manual switch live on the Cubemeet. The screens that edit them
-- come in slice 6c. registration_override: null follows the rules (deadline), 'closed' was closed
-- by hand, 'open' was reopened by hand (ignores the deadline, PRD 6.3; capacity still applies).
alter table public.cubemeets
  add column registration_capacity integer,
  add column registration_deadline timestamptz,
  add column registration_override text,
  add constraint cubemeets_registration_capacity_valid
    check (registration_capacity is null or registration_capacity >= 1),
  add constraint cubemeets_registration_override_valid
    check (registration_override is null or registration_override in ('open', 'closed'));

-- 2. Two new notification types, both about a Cubemeet (category cubemeets, cubemeet_id set).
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
      'participant_withdrew'
    )
  );

-- 3. The participants table (profile ids, never Auth ids). Deleting a Cubemeet deletes its rows.
create table public.cubemeet_participants (
  cubemeet_id uuid not null references public.cubemeets (id) on delete cascade,
  profile_id uuid not null references public.profiles (id),
  registered_at timestamptz not null default now(),
  primary key (cubemeet_id, profile_id)
);

create index cubemeet_participants_profile_id_idx on public.cubemeet_participants (profile_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users, writes only through the
-- functions below. Participant lists are visible to everyone who can read the Cubemeet (PRD 6.6);
-- the subquery on cubemeets runs under the caller's own row security.
alter table public.cubemeet_participants enable row level security;

grant select on table public.cubemeet_participants to authenticated;

create policy "cubemeet_participants_select_authenticated"
  on public.cubemeet_participants
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 4. One place decides the registration state, so register and read can never disagree.
-- concluded > closed (by hand) > full > deadline_passed (not when reopened by hand) > open.
create function public.cubemeet_registration_state(
  p_status text,
  p_override text,
  p_deadline timestamptz,
  p_capacity integer,
  p_count bigint
)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_status = 'concluded' then 'concluded'
    when p_override = 'closed' then 'closed'
    when p_capacity is not null and p_count >= p_capacity then 'full'
    when p_override is null and p_deadline is not null and p_deadline <= now()
      then 'deadline_passed'
    else 'open'
  end
$$;

revoke execute on function public.cubemeet_registration_state(
  text, text, timestamptz, integer, bigint
) from public, anon, authenticated;

-- 5. Register for a Cubemeet. Any signed-in user; Upcoming or Ongoing only (late registration is
-- allowed, PRD 8.3). A missing Cubemeet or a draft raises cubemeet_not_found; a Concluded one
-- raises invalid_status. The Cubemeet row is locked so two people cannot take the last slot.
-- Sends the person a confirmation notification (no actor).
create function public.register_for_cubemeet(p_cubemeet_id uuid)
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

  insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (p_cubemeet_id, v_user);

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (v_user, 'cubemeets', 'registration_confirmed', null, p_cubemeet_id);
end;
$$;

-- 6. Withdraw from a Cubemeet. Same access rules; not_registered if there is no row. Deletes the
-- row and notifies every organizer (the creator has an organizer row too) except the person.
create function public.withdraw_from_cubemeet(p_cubemeet_id uuid)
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

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status = 'concluded' then
    raise exception 'invalid_status';
  end if;

  delete from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id and profile_id = v_user;

  if not found then
    raise exception 'not_registered';
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select o.profile_id, 'cubemeets', 'participant_withdrew', v_user, p_cubemeet_id
  from public.cubemeet_organizers o
  where o.cubemeet_id = p_cubemeet_id and o.profile_id <> v_user;
end;
$$;

-- 7. Everything the registration block on the Cubemeet page needs, in one call. The state comes
-- from the server clock (open, full, closed, deadline_passed, concluded). A missing Cubemeet or a
-- draft raises cubemeet_not_found.
create function public.get_registration(p_cubemeet_id uuid)
returns table (
  participant_count integer,
  capacity integer,
  deadline timestamptz,
  is_registered boolean,
  my_registered_at timestamptz,
  state text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_override text;
  v_deadline timestamptz;
  v_capacity integer;
  v_count integer;
  v_registered timestamptz;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select c.status, c.registration_override, c.registration_deadline, c.registration_capacity
  into v_status, v_override, v_deadline, v_capacity
  from public.cubemeets c
  where c.id = p_cubemeet_id;

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  select count(*)::integer into v_count
  from public.cubemeet_participants p
  where p.cubemeet_id = p_cubemeet_id;

  select p.registered_at into v_registered
  from public.cubemeet_participants p
  where p.cubemeet_id = p_cubemeet_id and p.profile_id = v_user;

  return query
  select
    v_count,
    v_capacity,
    v_deadline,
    v_registered is not null,
    v_registered,
    public.cubemeet_registration_state(v_status, v_override, v_deadline, v_capacity, v_count);
end;
$$;

revoke execute on function public.register_for_cubemeet(uuid) from public, anon;
grant execute on function public.register_for_cubemeet(uuid) to authenticated;
revoke execute on function public.withdraw_from_cubemeet(uuid) from public, anon;
grant execute on function public.withdraw_from_cubemeet(uuid) to authenticated;
revoke execute on function public.get_registration(uuid) from public, anon;
grant execute on function public.get_registration(uuid) to authenticated;
