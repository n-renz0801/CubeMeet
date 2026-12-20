-- Phase 6 slice 6d: remove a participant (PRD 6.5). The creator and organizers can remove a
-- participant from an Upcoming or Ongoing Cubemeet. Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9. Owner decisions (20 Dec 2026): organizers remove only plain participants; only the
-- creator can remove an organizer's registration; the creator is never removable; only the removed
-- person is notified. Recording the removal in Activity History waits for Phase 10. Later phases
-- must extend remove_participant to delete the person's event registrations, round assignments and
-- solves (PRD 6.5), like withdraw_from_cubemeet. Removing a registration does not remove the
-- organizer role (PRD 5.3 keeps the two apart).

-- 1. One new notification type, about a Cubemeet (category cubemeets, cubemeet_id set, no actor).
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
      'removed_from_cubemeet'
    )
  );

-- 2. Remove a participant. Errors: not_signed_in; cubemeet_not_found (missing Cubemeet, a draft, or
-- a caller who is not the creator or an organizer); invalid_status (not Upcoming or Ongoing);
-- cannot_remove_creator (the target is the creator, which also covers the creator removing
-- themselves); not_allowed (an organizer who is not the creator tries to remove an organizer);
-- not_a_participant (no registration row). Deletes the row, so registering again starts clean, and
-- notifies the removed person (no actor).
create function public.remove_participant(p_cubemeet_id uuid, p_profile_id uuid)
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

  delete from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id and profile_id = p_profile_id;

  if not found then
    raise exception 'not_a_participant';
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select pr.id, 'cubemeets', 'removed_from_cubemeet', null, p_cubemeet_id
  from public.profiles pr
  where pr.id = p_profile_id and pr.deleted_at is null;
end;
$$;

revoke execute on function public.remove_participant(uuid, uuid) from public, anon;
grant execute on function public.remove_participant(uuid, uuid) to authenticated;
