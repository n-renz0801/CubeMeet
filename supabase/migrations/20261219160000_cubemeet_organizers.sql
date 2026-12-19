-- Phase 5 slice 3: Cubemeet organizers (screen 15). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9, "Screen 15 database rules". Only the creator appoints and removes organizers
-- (PRD 5.3). The creator ALSO has a row (added by a trigger, never removable); the Creator tag still
-- comes from cubemeets.creator_id. Organizers may edit and start a Cubemeet; only the creator
-- concludes or deletes it (those functions are unchanged).

-- 1. Notifications can now point at a Cubemeet, and one new type exists.
alter table public.notifications
  add column cubemeet_id uuid references public.cubemeets (id) on delete cascade;

create index notifications_cubemeet_id_idx on public.notifications (cubemeet_id);

alter table public.notifications drop constraint notifications_category_valid;
alter table public.notifications drop constraint notifications_type_valid;

alter table public.notifications
  add constraint notifications_category_valid
    check (category in ('friends', 'communities', 'cubemeets')),
  add constraint notifications_type_valid check (
    type in (
      'friend_request_received',
      'friend_request_accepted',
      'community_invitation_received',
      'community_transfer_received',
      'organizer_appointed'
    )
  ),
  add constraint notifications_cubemeet_matches check (
    (category = 'cubemeets') = (cubemeet_id is not null)
  );

-- 2. The organizers table (profile ids, never Auth ids). Deleting a Cubemeet deletes its rows.
create table public.cubemeet_organizers (
  cubemeet_id uuid not null references public.cubemeets (id) on delete cascade,
  profile_id uuid not null references public.profiles (id),
  appointed_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (cubemeet_id, profile_id)
);

create index cubemeet_organizers_profile_id_idx on public.cubemeet_organizers (profile_id);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users, writes only through the
-- functions below. Whoever can read the Cubemeet (a published one, or the creator's own draft) can
-- read its organizers; the subquery on cubemeets runs under the caller's own row security.
alter table public.cubemeet_organizers enable row level security;

grant select on table public.cubemeet_organizers to authenticated;

create policy "cubemeet_organizers_select_authenticated"
  on public.cubemeet_organizers
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 3. The creator is always the first organizer: every new Cubemeet (draft or published) gets a row.
create function public.cubemeets_add_creator_organizer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
  values (new.id, new.creator_id, new.creator_id);
  return new;
end;
$$;

revoke execute on function public.cubemeets_add_creator_organizer()
  from public, anon, authenticated;

create trigger cubemeets_add_creator_organizer
  after insert on public.cubemeets
  for each row execute function public.cubemeets_add_creator_organizer();

-- Every existing Cubemeet gets its creator row.
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
select id, creator_id, creator_id from public.cubemeets
on conflict do nothing;

-- 4. Appoint an organizer. Creator only, Upcoming or Ongoing only. A missing Cubemeet, a draft and
-- one of someone else raise cubemeet_not_found; a Concluded one raises invalid_status. Any
-- registered user can be appointed (user_not_found for an unknown or deleted profile); no
-- acceptance step. At most 50 organizers including the creator. Notifies the appointed person.
create function public.appoint_organizer(p_cubemeet_id uuid, p_user_id uuid)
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

  if p_user_id is null
    or not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;

  if exists (
    select 1 from public.cubemeet_organizers
    where cubemeet_id = p_cubemeet_id and profile_id = p_user_id
  ) then
    raise exception 'already_organizer';
  end if;

  if (select count(*) from public.cubemeet_organizers where cubemeet_id = p_cubemeet_id) >= 50 then
    raise exception 'organizer_limit_reached';
  end if;

  insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
  values (p_cubemeet_id, p_user_id, v_user);

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  values (p_user_id, 'cubemeets', 'organizer_appointed', v_user, p_cubemeet_id);
end;
$$;

-- 5. Remove an organizer. Same access rules. The creator cannot be removed (cannot_remove_creator);
-- someone who is not an organizer raises not_organizer. Nobody is notified.
create function public.remove_organizer(p_cubemeet_id uuid, p_user_id uuid)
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

  if p_user_id = v_creator then
    raise exception 'cannot_remove_creator';
  end if;

  delete from public.cubemeet_organizers
  where cubemeet_id = p_cubemeet_id and profile_id = p_user_id;

  if not found then
    raise exception 'not_organizer';
  end if;
end;
$$;

revoke execute on function public.appoint_organizer(uuid, uuid) from public, anon;
grant execute on function public.appoint_organizer(uuid, uuid) to authenticated;
revoke execute on function public.remove_organizer(uuid, uuid) from public, anon;
grant execute on function public.remove_organizer(uuid, uuid) to authenticated;

-- 6. update_cubemeet and start_cubemeet now accept any organizer (the creator included). Same
-- signatures, so their grants stay. An organizer who is not the creator may not change the
-- community at all (not even to Independent); the creator keeps the old community rule.
create or replace function public.update_cubemeet(
  p_id uuid,
  p_name text,
  p_description text,
  p_location_type text,
  p_venue text,
  p_address text,
  p_instructions text,
  p_platform text,
  p_link text,
  p_start_date date,
  p_start_time time,
  p_end_date date,
  p_end_time time,
  p_time_zone text,
  p_community_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
  v_community uuid;
  v_is_organizer boolean;
  v_name text := btrim(coalesce(p_name, ''));
  v_type text := coalesce(p_location_type, 'none');
  v_venue text := nullif(btrim(coalesce(p_venue, '')), '');
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_instructions text := nullif(btrim(coalesce(p_instructions, '')), '');
  v_platform text := nullif(btrim(coalesce(p_platform, '')), '');
  v_link text := nullif(btrim(coalesce(p_link, '')), '');
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status, community_id into v_creator, v_status, v_community
  from public.cubemeets
  where id = p_id
  for update;

  v_is_organizer := exists (
    select 1 from public.cubemeet_organizers where cubemeet_id = p_id and profile_id = v_user
  );

  if not found
    or (v_creator <> v_user and not v_is_organizer)
    or v_status not in ('upcoming', 'ongoing') then
    raise exception 'cubemeet_not_found';
  end if;

  if v_name = '' then
    raise exception 'name_required';
  end if;

  if p_community_id is distinct from v_community then
    if v_creator <> v_user then
      raise exception 'not_community_owner';
    end if;
    if p_community_id is not null
      and not exists (
        select 1 from public.communities where id = p_community_id and owner_id = v_user
      ) then
      raise exception 'not_community_owner';
    end if;
  end if;

  -- Keep only the fields of the chosen location type.
  if v_type <> 'physical' then
    v_venue := null;
    v_address := null;
    v_instructions := null;
  end if;
  if v_type <> 'online' then
    v_platform := null;
    v_link := null;
  end if;

  update public.cubemeets
  set name = v_name,
      description = nullif(btrim(coalesce(p_description, '')), ''),
      location_type = v_type,
      venue = v_venue,
      address = v_address,
      instructions = v_instructions,
      platform = v_platform,
      link = v_link,
      start_date = p_start_date,
      start_time = p_start_time,
      end_date = p_end_date,
      end_time = p_end_time,
      time_zone = coalesce(nullif(btrim(coalesce(p_time_zone, '')), ''), 'UTC'),
      community_id = p_community_id,
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$$;

create or replace function public.start_cubemeet(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
  v_is_organizer boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_id
  for update;

  v_is_organizer := exists (
    select 1 from public.cubemeet_organizers where cubemeet_id = p_id and profile_id = v_user
  );

  if not found
    or (v_creator <> v_user and not v_is_organizer)
    or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status <> 'upcoming' then
    raise exception 'invalid_status';
  end if;

  update public.cubemeets
  set status = 'ongoing',
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$$;
