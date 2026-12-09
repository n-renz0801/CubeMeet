-- Slice 3e: community invitations and ownership transfers (PRD section 4).
-- Owners invite existing users; the person accepts or declines. Owners hand a community to any
-- registered user; the recipient must accept. Everything is written through the functions below.

-- Notifications can now point at a community, and two new types exist.
alter table public.notifications
  add column community_id uuid references public.communities (id) on delete cascade;

create index notifications_community_id_idx on public.notifications (community_id);

alter table public.notifications drop constraint notifications_category_valid;
alter table public.notifications drop constraint notifications_type_valid;

alter table public.notifications
  add constraint notifications_category_valid check (category in ('friends', 'communities')),
  add constraint notifications_type_valid check (
    type in (
      'friend_request_received',
      'friend_request_accepted',
      'community_invitation_received',
      'community_transfer_received'
    )
  ),
  add constraint notifications_community_matches check (
    (category = 'communities') = (community_id is not null)
  );

-- Invitations. Finished rows stay as history; only one pending row per person and community.
create table public.community_invitations (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id),
  invitee_id uuid not null references public.profiles (id),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint community_invitations_status_valid
    check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  constraint community_invitations_not_self check (inviter_id <> invitee_id),
  constraint community_invitations_responded_matches
    check ((status = 'pending') = (responded_at is null))
);

create unique index community_invitations_one_pending_idx
  on public.community_invitations (community_id, invitee_id)
  where status = 'pending';
create index community_invitations_invitee_id_idx on public.community_invitations (invitee_id);
create index community_invitations_community_status_idx
  on public.community_invitations (community_id, status);

-- Ownership transfers. One pending transfer per community; `leave_after` says whether the
-- previous owner leaves the community once the transfer is accepted.
create table public.community_ownership_transfers (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  from_user_id uuid not null references public.profiles (id),
  to_user_id uuid not null references public.profiles (id),
  leave_after boolean not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint community_ownership_transfers_status_valid
    check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  constraint community_ownership_transfers_not_self check (from_user_id <> to_user_id),
  constraint community_ownership_transfers_responded_matches
    check ((status = 'pending') = (responded_at is null))
);

create unique index community_ownership_transfers_one_pending_idx
  on public.community_ownership_transfers (community_id)
  where status = 'pending';
create index community_ownership_transfers_to_user_id_idx
  on public.community_ownership_transfers (to_user_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users, writes only through
-- the functions. An invitation is visible to the invited person and the community's owner; a
-- transfer to the two people involved.
alter table public.community_invitations enable row level security;
alter table public.community_ownership_transfers enable row level security;

grant select on table public.community_invitations to authenticated;
grant select on table public.community_ownership_transfers to authenticated;

create policy "community_invitations_select_involved"
  on public.community_invitations
  for select
  to authenticated
  using (
    invitee_id = (select auth.uid())
    or exists (
      select 1 from public.communities c
      where c.id = community_invitations.community_id and c.owner_id = (select auth.uid())
    )
  );

create policy "community_ownership_transfers_select_involved"
  on public.community_ownership_transfers
  for select
  to authenticated
  using (
    to_user_id = (select auth.uid())
    or from_user_id = (select auth.uid())
  );

-- Invite a person to a community (owner only).
create function public.invite_to_community(p_community_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_user_id is null or p_user_id = v_user then
    raise exception 'cannot_invite_self';
  end if;

  -- Serializes this community's invitations so the cap of 100 cannot be passed by two calls.
  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;

  select status into v_status
  from public.community_members
  where community_id = p_community_id and user_id = p_user_id;

  if found then
    if v_status = 'member' then
      raise exception 'already_member';
    end if;
    -- The owner approves the request instead.
    raise exception 'has_pending_request';
  end if;

  if exists (
    select 1 from public.community_invitations
    where community_id = p_community_id and invitee_id = p_user_id and status = 'pending'
  ) then
    raise exception 'already_invited';
  end if;

  if (
    select count(*) from public.community_invitations
    where community_id = p_community_id and status = 'pending'
  ) >= 100 then
    raise exception 'too_many_pending';
  end if;

  begin
    insert into public.community_invitations (community_id, inviter_id, invitee_id)
    values (p_community_id, v_user, p_user_id);
  exception when unique_violation then
    raise exception 'already_invited';
  end;

  insert into public.notifications (user_id, category, type, actor_id, community_id)
  values (p_user_id, 'communities', 'community_invitation_received', v_user, p_community_id);
end;
$$;

-- Accept or decline an invitation you received. Accepting makes you a member, also in an
-- approval community, and replaces any other membership row you had there.
create function public.respond_to_community_invitation(p_community_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_accept is null then
    raise exception 'invalid_argument';
  end if;

  perform 1 from public.communities where id = p_community_id for share;
  if not found then
    raise exception 'community_not_found';
  end if;

  update public.community_invitations
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where community_id = p_community_id and invitee_id = v_user and status = 'pending';

  if not found then
    raise exception 'no_pending_invitation';
  end if;

  if p_accept then
    insert into public.community_members (community_id, user_id, status)
    values (p_community_id, v_user, 'member')
    on conflict (community_id, user_id) do update set status = 'member';
  end if;

  update public.notifications
  set read_at = coalesce(read_at, now())
  where user_id = v_user
    and community_id = p_community_id
    and type = 'community_invitation_received';
end;
$$;

-- Withdraw a pending invitation (owner only). Its notification disappears.
create function public.withdraw_community_invitation(p_community_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for share;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;

  update public.community_invitations
  set status = 'withdrawn', responded_at = now()
  where community_id = p_community_id and invitee_id = p_user_id and status = 'pending';

  if not found then
    raise exception 'no_pending_invitation';
  end if;

  delete from public.notifications
  where user_id = p_user_id
    and community_id = p_community_id
    and type = 'community_invitation_received';
end;
$$;

-- Offer the community to another registered user (owner only). Until the person accepts, the
-- owner stays owner. p_leave_after: leave the community once the transfer is accepted.
create function public.start_ownership_transfer(
  p_community_id uuid,
  p_user_id uuid,
  p_leave_after boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_leave_after is null then
    raise exception 'invalid_argument';
  end if;
  if p_user_id is null or p_user_id = v_user then
    raise exception 'cannot_transfer_to_self';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;
  if exists (
    select 1 from public.community_ownership_transfers
    where community_id = p_community_id and status = 'pending'
  ) then
    raise exception 'transfer_pending';
  end if;

  begin
    insert into public.community_ownership_transfers
      (community_id, from_user_id, to_user_id, leave_after)
    values (p_community_id, v_user, p_user_id, p_leave_after);
  exception when unique_violation then
    raise exception 'transfer_pending';
  end;

  insert into public.notifications (user_id, category, type, actor_id, community_id)
  values (p_user_id, 'communities', 'community_transfer_received', v_user, p_community_id);
end;
$$;

-- Accept or decline the ownership of a community offered to you. Accepting makes you the owner
-- and a member; the previous owner leaves or stays as a regular member, as they chose.
create function public.respond_to_ownership_transfer(p_community_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
  v_from uuid;
  v_leave boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_accept is null then
    raise exception 'invalid_argument';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;

  update public.community_ownership_transfers
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where community_id = p_community_id and to_user_id = v_user and status = 'pending'
  returning from_user_id, leave_after into v_from, v_leave;

  if not found then
    raise exception 'no_pending_transfer';
  end if;
  if v_from <> v_owner then
    raise exception 'transfer_outdated';
  end if;

  if p_accept then
    update public.communities set owner_id = v_user where id = p_community_id;

    insert into public.community_members (community_id, user_id, status)
    values (p_community_id, v_user, 'member')
    on conflict (community_id, user_id) do update set status = 'member';

    if v_leave then
      delete from public.community_members
      where community_id = p_community_id and user_id = v_from;
    else
      insert into public.community_members (community_id, user_id, status)
      values (p_community_id, v_from, 'member')
      on conflict (community_id, user_id) do update set status = 'member';
    end if;

    -- An invitation to the new owner is no longer needed.
    update public.community_invitations
    set status = 'withdrawn', responded_at = now()
    where community_id = p_community_id and invitee_id = v_user and status = 'pending';
  end if;

  update public.notifications
  set read_at = coalesce(read_at, now())
  where user_id = v_user
    and community_id = p_community_id
    and type = 'community_transfer_received';
end;
$$;

-- Withdraw a pending transfer (owner only). Its notification disappears.
create function public.withdraw_ownership_transfer(p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
  v_to uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;

  update public.community_ownership_transfers
  set status = 'withdrawn', responded_at = now()
  where community_id = p_community_id and from_user_id = v_user and status = 'pending'
  returning to_user_id into v_to;

  if not found then
    raise exception 'no_pending_transfer';
  end if;

  delete from public.notifications
  where user_id = v_to
    and community_id = p_community_id
    and type = 'community_transfer_received';
end;
$$;

-- Account deletion: pending invitations and transfers addressed to the person are closed.
-- (Same as before otherwise; the function keeps its permissions.)
create or replace function public.release_user_communities(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.communities where owner_id = p_user_id) then
    raise exception 'owns_community';
  end if;

  delete from public.community_members where user_id = p_user_id;

  update public.community_invitations
  set status = 'withdrawn', responded_at = now()
  where invitee_id = p_user_id and status = 'pending';

  update public.community_ownership_transfers
  set status = 'withdrawn', responded_at = now()
  where to_user_id = p_user_id and status = 'pending';
end;
$$;

-- Function permissions: a schema default cannot remove the built-in public execute right.
revoke execute on function public.invite_to_community(uuid, uuid) from public, anon;
revoke execute on function public.respond_to_community_invitation(uuid, boolean) from public, anon;
revoke execute on function public.withdraw_community_invitation(uuid, uuid) from public, anon;
revoke execute on function public.start_ownership_transfer(uuid, uuid, boolean) from public, anon;
revoke execute on function public.respond_to_ownership_transfer(uuid, boolean) from public, anon;
revoke execute on function public.withdraw_ownership_transfer(uuid) from public, anon;

grant execute on function public.invite_to_community(uuid, uuid) to authenticated;
grant execute on function public.respond_to_community_invitation(uuid, boolean) to authenticated;
grant execute on function public.withdraw_community_invitation(uuid, uuid) to authenticated;
grant execute on function public.start_ownership_transfer(uuid, uuid, boolean) to authenticated;
grant execute on function public.respond_to_ownership_transfer(uuid, boolean) to authenticated;
grant execute on function public.withdraw_ownership_transfer(uuid) to authenticated;
