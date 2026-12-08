-- Phase 3 (slice 3a): communities and membership.
-- Decisions: docs/DECISIONS_AND_OPEN_ITEMS.md, section "Phase 3 decisions".
-- Every write goes through a security definer function; nobody gets direct
-- insert, update or delete on these tables. Invitations and ownership transfer
-- come later (after the Phase 4 notifications).

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id),
  name text not null,
  description text,
  membership_type text not null default 'open',
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint communities_name_valid check (
    name = btrim(name)
    and char_length(name) between 3 and 50
    and name !~ '  '
    and name ~ '^[[:alnum:] .,''&_!-]+$'
  ),
  constraint communities_description_length check (
    description is null or char_length(description) <= 300
  ),
  constraint communities_membership_type_valid check (membership_type in ('open', 'approval'))
);

-- Names are unique ignoring upper and lower case.
create unique index communities_name_lower_key on public.communities (lower(name));
create index communities_owner_id_idx on public.communities (owner_id);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  status text not null,
  created_at timestamptz not null default now(),
  primary key (community_id, user_id),
  constraint community_members_status_valid check (status in ('member', 'pending'))
);

create index community_members_user_id_idx on public.community_members (user_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users.
alter table public.communities enable row level security;
alter table public.community_members enable row level security;

grant select on table public.communities to authenticated;
grant select on table public.community_members to authenticated;

create policy "communities_select_authenticated"
  on public.communities
  for select
  to authenticated
  using (true);

create policy "community_members_select_authenticated"
  on public.community_members
  for select
  to authenticated
  using (true);

-- Create a community. The owner gets a member row in the same step.
create function public.create_community(
  p_name text,
  p_description text,
  p_membership_type text default 'open'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  begin
    insert into public.communities (owner_id, name, description, membership_type)
    values (
      v_user,
      regexp_replace(btrim(coalesce(p_name, '')), ' {2,}', ' ', 'g'),
      nullif(btrim(coalesce(p_description, '')), ''),
      coalesce(p_membership_type, 'open')
    )
    returning id into v_id;
  exception when unique_violation then
    raise exception 'name_taken';
  end;

  insert into public.community_members (community_id, user_id, status)
  values (v_id, v_user, 'member');

  return v_id;
end;
$$;

-- Change name, description and membership type (owner only). Switching to open
-- approves every pending request at once.
create function public.update_community(
  p_community_id uuid,
  p_name text,
  p_description text,
  p_membership_type text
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

  begin
    update public.communities
    set name = regexp_replace(btrim(coalesce(p_name, '')), ' {2,}', ' ', 'g'),
        description = nullif(btrim(coalesce(p_description, '')), ''),
        membership_type = coalesce(p_membership_type, membership_type),
        updated_at = now()
    where id = p_community_id;
  exception when unique_violation then
    raise exception 'name_taken';
  end;

  if (select membership_type from public.communities where id = p_community_id) = 'open' then
    update public.community_members
    set status = 'member'
    where community_id = p_community_id and status = 'pending';
  end if;
end;
$$;

-- Join (open gives member) or ask to join (approval gives pending). Returns the new status.
create function public.join_community(p_community_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_type text;
  v_status text;
  v_new text;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select membership_type into v_type
  from public.communities
  where id = p_community_id
  for share;

  if not found then
    raise exception 'community_not_found';
  end if;

  select status into v_status
  from public.community_members
  where community_id = p_community_id and user_id = v_user;

  if found then
    if v_status = 'member' then
      raise exception 'already_member';
    end if;
    raise exception 'already_requested';
  end if;

  v_new := case when v_type = 'open' then 'member' else 'pending' end;

  begin
    insert into public.community_members (community_id, user_id, status)
    values (p_community_id, v_user, v_new);
  exception when unique_violation then
    raise exception 'already_requested';
  end;

  return v_new;
end;
$$;

-- Withdraw your own pending request.
create function public.cancel_join_request(p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  delete from public.community_members
  where community_id = p_community_id and user_id = v_user and status = 'pending';

  if not found then
    raise exception 'no_pending_request';
  end if;
end;
$$;

-- Approve or decline a pending request (owner only).
create function public.respond_to_join_request(
  p_community_id uuid,
  p_user_id uuid,
  p_approve boolean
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
  if v_user is null then
    raise exception 'not_signed_in';
  end if;
  if p_approve is null then
    raise exception 'invalid_argument';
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

  if p_approve then
    update public.community_members
    set status = 'member'
    where community_id = p_community_id and user_id = p_user_id and status = 'pending';
  else
    delete from public.community_members
    where community_id = p_community_id and user_id = p_user_id and status = 'pending';
  end if;

  if not found then
    raise exception 'no_pending_request';
  end if;
end;
$$;

-- Leave a community. The owner cannot leave (ownership transfer comes later).
create function public.leave_community(p_community_id uuid)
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
  where id = p_community_id;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner = v_user then
    raise exception 'owner_cannot_leave';
  end if;

  delete from public.community_members
  where community_id = p_community_id and user_id = v_user and status = 'member';

  if not found then
    raise exception 'not_a_member';
  end if;
end;
$$;

-- Remove a member (owner only). The owner cannot be removed.
create function public.remove_community_member(p_community_id uuid, p_user_id uuid)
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
  if p_user_id = v_owner then
    raise exception 'cannot_remove_owner';
  end if;

  delete from public.community_members
  where community_id = p_community_id and user_id = p_user_id and status = 'member';

  if not found then
    raise exception 'not_a_member';
  end if;
end;
$$;

-- Delete a community and its member rows (owner only). Cubemeets do not exist yet.
create function public.delete_community(p_community_id uuid)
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
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;

  delete from public.communities where id = p_community_id;
end;
$$;

-- Account deletion helper (called later by the account deletion function).
-- Refuses while the person owns a community; otherwise removes every
-- membership and pending request of that person.
create function public.release_user_communities(p_user_id uuid)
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
end;
$$;

-- Function permissions: a schema default cannot remove the built-in public execute right.
revoke execute on function public.create_community(text, text, text) from public, anon;
revoke execute on function public.update_community(uuid, text, text, text) from public, anon;
revoke execute on function public.join_community(uuid) from public, anon;
revoke execute on function public.cancel_join_request(uuid) from public, anon;
revoke execute on function public.respond_to_join_request(uuid, uuid, boolean) from public, anon;
revoke execute on function public.leave_community(uuid) from public, anon;
revoke execute on function public.remove_community_member(uuid, uuid) from public, anon;
revoke execute on function public.delete_community(uuid) from public, anon;
revoke execute on function public.release_user_communities(uuid) from public, anon, authenticated;

grant execute on function public.create_community(text, text, text) to authenticated;
grant execute on function public.update_community(uuid, text, text, text) to authenticated;
grant execute on function public.join_community(uuid) to authenticated;
grant execute on function public.cancel_join_request(uuid) to authenticated;
grant execute on function public.respond_to_join_request(uuid, uuid, boolean) to authenticated;
grant execute on function public.leave_community(uuid) to authenticated;
grant execute on function public.remove_community_member(uuid, uuid) to authenticated;
grant execute on function public.delete_community(uuid) to authenticated;
grant execute on function public.release_user_communities(uuid) to service_role;
