-- Phase 5 slice 4: Cubemeet ownership offers (screen 16). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9, "Screen 16 database rules", and PRD 5.4. The creator offers the Cubemeet to any other
-- registered user; the person accepts or declines; the creator can withdraw. Until acceptance the
-- creator stays creator. After acceptance the person is the creator and the previous creator stays
-- an organizer (the creator-row design of the organizers migration keeps both rows). Offers do not
-- expire. Concluding a Cubemeet cancels its pending offer. Deleting a Cubemeet deletes its offers.

-- 1. Three new notification types (all in the 'cubemeets' category).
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
      'ownership_offer_declined'
    )
  );

-- 2. The offers table (profile ids, never Auth ids). Finished rows stay as history; only one
-- pending row per Cubemeet.
create table public.cubemeet_ownership_offers (
  id uuid primary key default gen_random_uuid(),
  cubemeet_id uuid not null references public.cubemeets (id) on delete cascade,
  from_user_id uuid not null references public.profiles (id),
  to_user_id uuid not null references public.profiles (id),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint cubemeet_ownership_offers_status_valid
    check (status in ('pending', 'accepted', 'declined', 'withdrawn', 'cancelled')),
  constraint cubemeet_ownership_offers_not_self check (from_user_id <> to_user_id),
  constraint cubemeet_ownership_offers_responded_matches
    check ((status = 'pending') = (responded_at is null))
);

create unique index cubemeet_ownership_offers_one_pending_idx
  on public.cubemeet_ownership_offers (cubemeet_id)
  where status = 'pending';
create index cubemeet_ownership_offers_to_user_id_idx
  on public.cubemeet_ownership_offers (to_user_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users, writes only through the
-- functions below. An offer is visible to the two people involved.
alter table public.cubemeet_ownership_offers enable row level security;

grant select on table public.cubemeet_ownership_offers to authenticated;

create policy "cubemeet_ownership_offers_select_involved"
  on public.cubemeet_ownership_offers
  for select
  to authenticated
  using (
    to_user_id = (select auth.uid())
    or from_user_id = (select auth.uid())
  );

-- 3. Offer the Cubemeet to another registered user. Creator only, Upcoming or Ongoing only. A
-- missing Cubemeet, a draft and one of someone else raise cubemeet_not_found; a Concluded one
-- raises invalid_status. Organizers can receive an offer. Notifies the recipient only.
create function public.offer_cubemeet_ownership(p_cubemeet_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if p_user_id is null or p_user_id = v_user then
    raise exception 'cannot_transfer_to_self';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;

  if exists (
    select 1 from public.cubemeet_ownership_offers
    where cubemeet_id = p_cubemeet_id and status = 'pending'
  ) then
    raise exception 'offer_pending';
  end if;

  begin
    insert into public.cubemeet_ownership_offers (cubemeet_id, from_user_id, to_user_id)
    values (p_cubemeet_id, v_user, p_user_id);
  exception when unique_violation then
    raise exception 'offer_pending';
  end;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (p_user_id, 'cubemeets', 'ownership_offer_received', v_user, p_cubemeet_id);
end;
$$;

-- 4. Accept or decline an offer made to you. Accepting makes you the creator and gives you an
-- organizer row if you had none; the previous creator keeps their row. The previous creator is
-- notified of the answer; your own notification is marked read.
create function public.respond_to_cubemeet_offer(p_cubemeet_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_from uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_accept is null then
    raise exception 'invalid_argument';
  end if;

  select creator_id into v_creator
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found then
    raise exception 'cubemeet_not_found';
  end if;

  update public.cubemeet_ownership_offers
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where cubemeet_id = p_cubemeet_id and to_user_id = v_user and status = 'pending'
  returning from_user_id into v_from;

  if not found then
    raise exception 'no_pending_offer';
  end if;
  if v_from <> v_creator then
    raise exception 'offer_outdated';
  end if;

  if p_accept then
    update public.cubemeets
    set creator_id = v_user,
        updated_at = now()
    where id = p_cubemeet_id;

    insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
    values (p_cubemeet_id, v_user, v_from)
    on conflict (cubemeet_id, profile_id) do nothing;
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (
    v_from,
    'cubemeets',
    case when p_accept then 'ownership_offer_accepted' else 'ownership_offer_declined' end,
    v_user,
    p_cubemeet_id
  );

  update public.notifications
  set read_at = coalesce(read_at, now())
  where user_id = v_user
    and cubemeet_id = p_cubemeet_id
    and type = 'ownership_offer_received';
end;
$$;

-- 5. Withdraw the pending offer (creator only). The recipient's notification disappears.
create function public.withdraw_cubemeet_offer(p_cubemeet_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
  v_to uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  update public.cubemeet_ownership_offers
  set status = 'withdrawn', responded_at = now()
  where cubemeet_id = p_cubemeet_id and from_user_id = v_user and status = 'pending'
  returning to_user_id into v_to;

  if not found then
    raise exception 'no_pending_offer';
  end if;

  delete from public.notifications
  where user_id = v_to
    and cubemeet_id = p_cubemeet_id
    and type = 'ownership_offer_received';
end;
$$;

-- 6. Concluding a Cubemeet cancels its pending offer and removes the recipient's notification.
-- A trigger, so conclude_cubemeet itself stays unchanged.
create function public.cubemeets_cancel_offer_on_conclude()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
begin
  update public.cubemeet_ownership_offers
  set status = 'cancelled', responded_at = now()
  where cubemeet_id = new.id and status = 'pending'
  returning to_user_id into v_to;

  if found then
    delete from public.notifications
    where user_id = v_to
      and cubemeet_id = new.id
      and type = 'ownership_offer_received';
  end if;

  return new;
end;
$$;

create trigger cubemeets_cancel_offer_on_conclude
  after update of status on public.cubemeets
  for each row
  when (new.status = 'concluded' and old.status is distinct from new.status)
  execute function public.cubemeets_cancel_offer_on_conclude();

-- Function permissions: a schema default cannot remove the built-in public execute right.
revoke execute on function public.cubemeets_cancel_offer_on_conclude()
  from public, anon, authenticated;
revoke execute on function public.offer_cubemeet_ownership(uuid, uuid) from public, anon;
revoke execute on function public.respond_to_cubemeet_offer(uuid, boolean) from public, anon;
revoke execute on function public.withdraw_cubemeet_offer(uuid) from public, anon;

grant execute on function public.offer_cubemeet_ownership(uuid, uuid) to authenticated;
grant execute on function public.respond_to_cubemeet_offer(uuid, boolean) to authenticated;
grant execute on function public.withdraw_cubemeet_offer(uuid) to authenticated;
