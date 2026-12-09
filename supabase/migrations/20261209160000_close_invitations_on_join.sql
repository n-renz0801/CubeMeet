-- Slice 3e: when an invited person becomes a member by any path (Join, an approved request,
-- the community switching to open, or an accepted ownership transfer), the pending invitation
-- is closed as accepted and its notification is marked read. Without this the invitation would
-- stay pending and keep counting toward the cap of 100.

create function public.close_invitation_on_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.community_invitations
  set status = 'accepted', responded_at = now()
  where community_id = new.community_id and invitee_id = new.user_id and status = 'pending';

  if found then
    update public.notifications
    set read_at = coalesce(read_at, now())
    where user_id = new.user_id
      and community_id = new.community_id
      and type = 'community_invitation_received';
  end if;

  return null;
end;
$$;

revoke execute on function public.close_invitation_on_membership() from public, anon, authenticated;

create trigger community_members_close_invitation
  after insert or update of status on public.community_members
  for each row
  when (new.status = 'member')
  execute function public.close_invitation_on_membership();
