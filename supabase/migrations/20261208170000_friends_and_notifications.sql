-- Phase 4 (slice 4a): friends, global user search and in-app notifications.
-- Decisions (owner, 8 Dec 2026): a rejected request can be sent again at any time; the only
-- anti-spam rule is a cap of 100 pending outgoing requests per person; the only notifications
-- for now are friend notifications (request received, request accepted); the category on/off
-- switches are deferred; the Friends screen lives in the Profile tab (slice 4d).
-- Every write goes through a security definer function; nobody gets direct insert, update or
-- delete on these tables. Notifications are created inside the friend functions.
-- Rejecting, cancelling and unfriending delete the friendship row, so a pair has at most one
-- row and a request can be sent again right after a rejection.

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id),
  addressee_id uuid not null references public.profiles (id),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint friendships_status_valid check (status in ('pending', 'accepted')),
  constraint friendships_not_self check (requester_id <> addressee_id)
);

-- One row per pair, whichever person sent the request.
create unique index friendships_pair_key
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_requester_id_idx on public.friendships (requester_id);
create index friendships_addressee_id_idx on public.friendships (addressee_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  category text not null,
  type text not null,
  actor_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint notifications_category_valid check (category in ('friends')),
  constraint notifications_type_valid check (
    type in ('friend_request_received', 'friend_request_accepted')
  )
);

create index notifications_user_id_created_at_idx
  on public.notifications (user_id, created_at desc);
create index notifications_actor_id_idx on public.notifications (actor_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users.
alter table public.friendships enable row level security;
alter table public.notifications enable row level security;

grant select on table public.friendships to authenticated;
grant select on table public.notifications to authenticated;

-- Friend lists are visible to logged-in users (PRD 14.1); pending requests only to the two people.
create policy "friendships_select_authenticated"
  on public.friendships
  for select
  to authenticated
  using (
    status = 'accepted'
    or requester_id = (select auth.uid())
    or addressee_id = (select auth.uid())
  );

-- Notifications are private to their recipient.
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Send a friend request.
create function public.send_friend_request(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_requester uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_user_id is null or p_user_id = v_user then
    raise exception 'cannot_friend_self';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;

  -- Serializes this person's sends so the cap of 100 cannot be passed by two calls at once.
  perform 1 from public.profiles where id = v_user for no key update;

  select requester_id, status into v_requester, v_status
  from public.friendships
  where (requester_id = v_user and addressee_id = p_user_id)
     or (requester_id = p_user_id and addressee_id = v_user);

  if found then
    if v_status = 'accepted' then
      raise exception 'already_friends';
    end if;
    if v_requester = v_user then
      raise exception 'already_requested';
    end if;
    raise exception 'incoming_request_exists';
  end if;

  if (
    select count(*) from public.friendships
    where requester_id = v_user and status = 'pending'
  ) >= 100 then
    raise exception 'too_many_pending';
  end if;

  begin
    insert into public.friendships (requester_id, addressee_id, status)
    values (v_user, p_user_id, 'pending');
  exception when unique_violation then
    raise exception 'already_requested';
  end;

  insert into public.notifications (user_id, category, type, actor_id)
  values (p_user_id, 'friends', 'friend_request_received', v_user);
end;
$$;

-- Accept or reject a request that someone sent to you. Rejecting deletes the row.
create function public.respond_to_friend_request(p_requester_id uuid, p_accept boolean)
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
  if p_accept is null then
    raise exception 'invalid_argument';
  end if;

  if p_accept then
    update public.friendships
    set status = 'accepted', accepted_at = now()
    where requester_id = p_requester_id and addressee_id = v_user and status = 'pending';
  else
    delete from public.friendships
    where requester_id = p_requester_id and addressee_id = v_user and status = 'pending';
  end if;

  if not found then
    raise exception 'no_pending_request';
  end if;

  if p_accept then
    insert into public.notifications (user_id, category, type, actor_id)
    values (p_requester_id, 'friends', 'friend_request_accepted', v_user);
  end if;
end;
$$;

-- Withdraw a request you sent. The other person's "request received" notification goes too.
create function public.cancel_friend_request(p_user_id uuid)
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

  delete from public.friendships
  where requester_id = v_user and addressee_id = p_user_id and status = 'pending';

  if not found then
    raise exception 'no_pending_request';
  end if;

  delete from public.notifications
  where user_id = p_user_id and actor_id = v_user and type = 'friend_request_received';
end;
$$;

-- Unfriend. Competition records and history are not touched (they do not exist yet).
create function public.remove_friend(p_user_id uuid)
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

  delete from public.friendships
  where status = 'accepted'
    and ((requester_id = v_user and addressee_id = p_user_id)
      or (requester_id = p_user_id and addressee_id = v_user));

  if not found then
    raise exception 'not_a_friend';
  end if;
end;
$$;

-- Global user search (PRD 14.2): display name or username, anywhere in the text, ignoring case.
-- Needs at least two characters (fewer returns nothing). Never returns you or a deleted account.
-- Relevance: exact username first, then names that start with the text, then the rest, then
-- display name. The characters % and _ and the backslash are matched literally.
-- relationship is one of none, friends, request_sent, request_received.
create function public.search_users(p_search text, p_limit integer default 30)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_path text,
  relationship text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_search text := btrim(coalesce(p_search, ''));
  v_escaped text;
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 50);
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  if char_length(v_search) < 2 then
    return;
  end if;

  v_escaped := replace(replace(replace(v_search, '\', '\\'), '%', '\%'), '_', '\_');

  return query
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_path,
    case
      when f.id is null then 'none'
      when f.status = 'accepted' then 'friends'
      when f.requester_id = v_user then 'request_sent'
      else 'request_received'
    end
  from public.profiles p
  left join public.friendships f
    on (f.requester_id = v_user and f.addressee_id = p.id)
    or (f.addressee_id = v_user and f.requester_id = p.id)
  where p.deleted_at is null
    and p.id <> v_user
    and (p.username ilike '%' || v_escaped || '%' or p.display_name ilike '%' || v_escaped || '%')
  order by
    case
      when lower(p.username) = lower(v_search) then 0
      when p.username ilike v_escaped || '%' or p.display_name ilike v_escaped || '%' then 1
      else 2
    end,
    lower(p.display_name),
    p.username
  limit v_limit;
end;
$$;

-- Notification actions (the app reads the table itself; RLS shows only your own rows).
create function public.mark_notification_read(p_notification_id uuid)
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

  update public.notifications
  set read_at = coalesce(read_at, now())
  where id = p_notification_id and user_id = v_user;

  if not found then
    raise exception 'notification_not_found';
  end if;
end;
$$;

create function public.mark_all_notifications_read()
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

  update public.notifications
  set read_at = now()
  where user_id = v_user and read_at is null;
end;
$$;

create function public.delete_notification(p_notification_id uuid)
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

  delete from public.notifications
  where id = p_notification_id and user_id = v_user;

  if not found then
    raise exception 'notification_not_found';
  end if;
end;
$$;

create function public.clear_notifications()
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

  delete from public.notifications where user_id = v_user;
end;
$$;

-- Account deletion helper (called later by the account deletion function, like
-- release_user_communities). Removes the person's friendships and requests in both directions
-- and every notification they received or caused.
create function public.release_user_social(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.friendships
  where requester_id = p_user_id or addressee_id = p_user_id;

  delete from public.notifications
  where user_id = p_user_id or actor_id = p_user_id;
end;
$$;

-- Function permissions: a schema default cannot remove the built-in public execute right.
revoke execute on function public.send_friend_request(uuid) from public, anon;
revoke execute on function public.respond_to_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.cancel_friend_request(uuid) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.search_users(text, integer) from public, anon;
revoke execute on function public.mark_notification_read(uuid) from public, anon;
revoke execute on function public.mark_all_notifications_read() from public, anon;
revoke execute on function public.delete_notification(uuid) from public, anon;
revoke execute on function public.clear_notifications() from public, anon;
revoke execute on function public.release_user_social(uuid) from public, anon, authenticated;

grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_to_friend_request(uuid, boolean) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.search_users(text, integer) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
grant execute on function public.delete_notification(uuid) to authenticated;
grant execute on function public.clear_notifications() to authenticated;
grant execute on function public.release_user_social(uuid) to service_role;
