-- Phase 6 slice 6c: registration settings (PRD 6.2 and 6.3). The creator and any organizer can set
-- the capacity, the deadline and close or reopen registration by hand. Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9. Recording these changes in Activity History waits for
-- Phase 10 (owner, 19 Dec 2026); deadline changes DO notify the participants (PRD 6.3).

-- 1. One new notification type, about a Cubemeet (category cubemeets, cubemeet_id set). The actor is
-- the person who changed the deadline.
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
      'registration_deadline_changed'
    )
  );

-- 2. get_registration now also says whether the caller may change the settings (the creator or an
-- organizer of an Upcoming or Ongoing Cubemeet) and returns the manual switch ('closed' was closed
-- by hand, 'open' was reopened by hand after the deadline, empty follows the rules). The returned
-- columns change, so the function is dropped and created again with the same grants.
drop function public.get_registration(uuid);

create function public.get_registration(p_cubemeet_id uuid)
returns table (
  participant_count integer,
  capacity integer,
  deadline timestamptz,
  is_registered boolean,
  my_registered_at timestamptz,
  state text,
  can_manage boolean,
  manual_override text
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
  v_organizer boolean;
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

  v_organizer := exists (
    select 1 from public.cubemeet_organizers o
    where o.cubemeet_id = p_cubemeet_id and o.profile_id = v_user
  );

  return query
  select
    v_count,
    v_capacity,
    v_deadline,
    v_registered is not null,
    v_registered,
    public.cubemeet_registration_state(v_status, v_override, v_deadline, v_capacity, v_count),
    v_organizer and v_status in ('upcoming', 'ongoing'),
    v_override;
end;
$$;

revoke execute on function public.get_registration(uuid) from public, anon;
grant execute on function public.get_registration(uuid) to authenticated;

-- 3. Save the three settings at once. Creator or organizer only, Upcoming or Ongoing only. A
-- missing Cubemeet, a draft and a caller who is not an organizer raise cubemeet_not_found; a
-- Concluded Cubemeet raises invalid_status. p_capacity is 1 or more, or null for no limit
-- (invalid_capacity); lowering it below the number registered removes nobody (PRD 6.2). p_deadline
-- null means no deadline. p_override is null, 'open' or 'closed' (invalid_override). The caller
-- sends the CURRENT override back unless the person chose Open or Closed, so changing only the
-- deadline never reopens a registration that was closed by hand (PRD 6.3). 'open' is only kept
-- when there is a deadline in the past (reopening by hand matters only then); otherwise it is
-- stored as null, so a deadline set later closes registration again. A changed deadline (set,
-- moved or removed) notifies every participant except the caller.
create function public.update_registration_settings(
  p_cubemeet_id uuid,
  p_capacity integer,
  p_deadline timestamptz,
  p_override text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_old_deadline timestamptz;
  v_override text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, registration_deadline into v_status, v_old_deadline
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

  if p_capacity is not null and p_capacity < 1 then
    raise exception 'invalid_capacity';
  end if;

  if p_override is not null and p_override not in ('open', 'closed') then
    raise exception 'invalid_override';
  end if;

  v_override := case
    when p_override = 'open' and (p_deadline is null or p_deadline > now()) then null
    else p_override
  end;

  update public.cubemeets
  set registration_capacity = p_capacity,
      registration_deadline = p_deadline,
      registration_override = v_override,
      updated_at = now()
  where id = p_cubemeet_id;

  if p_deadline is distinct from v_old_deadline then
    insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
    select p.profile_id, 'cubemeets', 'registration_deadline_changed', v_user, p_cubemeet_id
    from public.cubemeet_participants p
    join public.profiles pr on pr.id = p.profile_id and pr.deleted_at is null
    where p.cubemeet_id = p_cubemeet_id and p.profile_id <> v_user;
  end if;
end;
$$;

revoke execute on function public.update_registration_settings(uuid, integer, timestamptz, text)
  from public, anon;
grant execute on function public.update_registration_settings(uuid, integer, timestamptz, text)
  to authenticated;
