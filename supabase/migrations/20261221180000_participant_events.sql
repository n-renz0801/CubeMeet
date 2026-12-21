-- Phase 7 slice 7c part 2: events on the Participants list, and the creator or an organizer
-- removing someone from one event (PRD 6.5). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md, section 9.
-- Same rights as remove_participant, and it works while registration is closed. Only the removed
-- person is notified. Later phases must extend remove_participant_event to delete the event's round
-- assignments and solves.

-- 1. One new notification type, about a Cubemeet and an event (event_code set, no actor).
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
      'removed_from_event'
    )
  );

-- 2. Remove one person from one event. They stay registered for the Cubemeet, even with no events
-- left. Errors: as remove_participant, plus event_not_found (they are not entered in that event).
create function public.remove_participant_event(
  p_cubemeet_id uuid,
  p_profile_id uuid,
  p_code text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_creator uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, creator_id into v_status, v_creator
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

  if p_profile_id = v_creator then
    raise exception 'cannot_remove_creator';
  end if;

  if v_user <> v_creator
    and exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id
    ) then
    raise exception 'not_allowed';
  end if;

  if not exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id
  ) then
    raise exception 'not_a_participant';
  end if;

  delete from public.cubemeet_event_registrations
  where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id and event_code = p_code;

  if not found then
    raise exception 'event_not_found';
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  select pr.id, 'cubemeets', 'removed_from_event', null, p_cubemeet_id, p_code
  from public.profiles pr
  where pr.id = p_profile_id and pr.deleted_at is null;
end;
$$;

revoke execute on function public.remove_participant_event(uuid, uuid, text) from public, anon;
grant execute on function public.remove_participant_event(uuid, uuid, text) to authenticated;

-- 3. The Participants list now also returns each person's events in catalog order (empty arrays
-- when they entered none). The return type changes, so the function is dropped and created again;
-- everything else is as in 20261219230000.
drop function public.list_cubemeet_participants(uuid, text, integer, integer);

create function public.list_cubemeet_participants(
  p_cubemeet_id uuid,
  p_search text default null,
  p_limit integer default 21,
  p_offset integer default 0
)
returns table (
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text,
  registered_at timestamptz,
  role text,
  total_count bigint,
  event_codes text[],
  event_names text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    pr.id,
    pr.display_name::text,
    pr.username::text,
    pr.avatar_path::text,
    p.registered_at,
    case
      when c.creator_id = p.profile_id then 'creator'
      when exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = p.cubemeet_id and o.profile_id = p.profile_id
      ) then 'organizer'
      else 'participant'
    end,
    (
      select count(*)
      from public.cubemeet_participants p2
      join public.profiles pr2 on pr2.id = p2.profile_id
      where p2.cubemeet_id = p_cubemeet_id and pr2.deleted_at is null
    ),
    array(
      select r.event_code::text
      from public.cubemeet_event_registrations r
      join public.event_catalog ec on ec.code = r.event_code
      where r.cubemeet_id = p.cubemeet_id and r.profile_id = p.profile_id
      order by ec.sort_order
    ),
    array(
      select ec.name::text
      from public.cubemeet_event_registrations r
      join public.event_catalog ec on ec.code = r.event_code
      where r.cubemeet_id = p.cubemeet_id and r.profile_id = p.profile_id
      order by ec.sort_order
    )
  from public.cubemeet_participants p
  join public.profiles pr on pr.id = p.profile_id
  join public.cubemeets c on c.id = p.cubemeet_id
  where p.cubemeet_id = p_cubemeet_id
    and pr.deleted_at is null
    and (
      nullif(btrim(p_search), '') is null
      or pr.display_name ilike
        '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        escape '\'
      or pr.username ilike
        '%' || replace(replace(replace(left(btrim(p_search), 100), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        escape '\'
    )
  order by lower(pr.display_name), pr.display_name, pr.id
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0)
$$;

revoke execute on function public.list_cubemeet_participants(uuid, text, integer, integer)
  from public, anon;
grant execute on function public.list_cubemeet_participants(uuid, text, integer, integer)
  to authenticated;
