-- D19: the three phone notifications (owner, 31 Dec 2026).
-- * A Cubemeet that starts tells everyone who joined; a new public one tells everyone with an account.
--   Both also stand behind the bell. Nobody hears about what they did themselves.
-- * A Cubemeet is announced once, when it is made or when it goes public later. Drafts, private ones
--   and those of a private community are not. A private community that goes public announces nothing.
-- * push_devices holds the phones that want them. New rows of the three types go to the Edge Function
--   `push`, whose address and secret stand in Vault as `push_url` and `push_secret`. Without those two
--   nothing is sent. Sending never stops what caused it.

create extension if not exists pg_net with schema extensions;

-- 1. Two new types.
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
      'removed_from_event',
      'event_ended',
      'event_reopened',
      'advanced_to_round',
      'cubemeet_started',
      'cubemeet_created'
    )
  );

-- 2. When everyone was told about it. What is public today counts as told.
alter table public.cubemeets add column announced_at timestamptz;

update public.cubemeets
set announced_at = published_at
where status <> 'draft' and not public.cubemeet_private(is_private, community_id);

-- Tells everyone once. Does nothing for a draft, a finished or a private one, or when it was done.
create function public.announce_cubemeet(p_cubemeet_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator uuid;
begin
  update public.cubemeets
  set announced_at = now()
  where id = p_cubemeet_id
    and status in ('upcoming', 'ongoing')
    and announced_at is null
    and not public.cubemeet_private(is_private, community_id)
  returning creator_id into v_creator;

  if not found then
    return;
  end if;

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select p.id, 'cubemeets', 'cubemeet_created', v_creator, p_cubemeet_id
  from public.profiles p
  where p.deleted_at is null
    and p.id <> v_creator
    and p.id is distinct from (select auth.uid());
end;
$$;

revoke execute on function public.announce_cubemeet(uuid) from public, anon, authenticated;

-- 3. The phones that want notifications. No access for the app: a token is an address anyone could
-- send to. A phone belongs to one account at a time.
create table public.push_devices (
  token text primary key,
  profile_id uuid not null references public.profiles (id),
  -- The last sending, until its receipt was read.
  ticket_id text,
  ticket_at timestamptz,
  -- "New Cubemeet" messages in the 24 hours from new_since.
  new_count smallint not null default 0,
  new_since timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_devices_token_valid check (
    char_length(token) <= 200 and token ~ '^Expo(nent)?PushToken\[[^][[:space:]]+\]$'
  )
);

create index push_devices_profile_id_idx on public.push_devices (profile_id);

alter table public.push_devices enable row level security;

-- Turns this phone on for the account in use, also when it belonged to another one. At most 10 phones
-- per account; the ones not used for longest go.
create function public.save_push_device(p_token text)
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
  if p_token is null then
    raise exception 'invalid_token';
  end if;

  insert into public.push_devices (token, profile_id)
  values (p_token, v_user)
  on conflict (token) do update
  set profile_id = excluded.profile_id, updated_at = now();

  delete from public.push_devices
  where token in (
    select d.token from public.push_devices d
    where d.profile_id = v_user and d.token <> p_token
    order by d.updated_at desc
    offset 9
  );
end;
$$;

-- Needs no account: a phone that was offline while logging out does it at its next start. Only the
-- phone itself knows its token.
create function public.remove_push_device(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices where token = p_token;
$$;

revoke execute on function public.save_push_device(text), public.remove_push_device(text)
  from public, anon;
grant execute on function public.save_push_device(text) to authenticated;
grant execute on function public.remove_push_device(text) to anon, authenticated;

-- 4. For the Edge Function only.
-- What to send where. Counts "new Cubemeet" per phone: at most 4 in 24 hours, also when several are
-- made at the same moment, because each update waits for the one before it.
create function public.claim_push_messages(p_ids uuid[])
returns table (
  token text,
  notification_id uuid,
  type text,
  cubemeet_id uuid,
  cubemeet_name text,
  event_code text,
  event_name text,
  actor_name text,
  start_date date,
  place text
)
language sql
security definer
set search_path = ''
as $$
  with counted as (
    update public.push_devices d
    set new_count = case
          when d.new_since > now() - interval '24 hours' then d.new_count + 1 else 1
        end,
        new_since = case
          when d.new_since > now() - interval '24 hours' then d.new_since else now()
        end
    from public.notifications n
    join public.cubemeets c on c.id = n.cubemeet_id
    where n.id = any (p_ids)
      and n.type = 'cubemeet_created'
      and d.profile_id = n.user_id
      and not public.cubemeet_private(c.is_private, c.community_id)
      and (d.new_since is null or d.new_since <= now() - interval '24 hours' or d.new_count < 4)
    returning d.token, n.id
  ),
  wanted as (
    select k.token, k.id from counted k
    union all
    select d.token, n.id
    from public.notifications n
    join public.push_devices d on d.profile_id = n.user_id
    where n.id = any (p_ids) and n.type in ('event_ended', 'cubemeet_started')
  )
  select w.token, n.id, n.type, c.id, c.name, n.event_code, e.name, a.display_name, c.start_date,
    coalesce(c.venue, c.platform)
  from wanted w
  join public.notifications n on n.id = w.id
  join public.cubemeets c on c.id = n.cubemeet_id
  left join public.event_catalog e on e.code = n.event_code
  left join public.profiles a on a.id = n.actor_id and a.deleted_at is null
$$;

-- Expo knows after a while whether a message arrived. Hands out each ticket once.
create function public.take_push_tickets()
returns table (token text, ticket_id text)
language sql
security definer
set search_path = ''
as $$
  with due as (
    select d.token, d.ticket_id
    from public.push_devices d
    where d.ticket_id is not null and d.ticket_at < now() - interval '15 minutes'
    order by d.ticket_at
    limit 1000
    for update skip locked
  )
  update public.push_devices d
  set ticket_id = null, ticket_at = null
  from due
  where d.token = due.token
  returning d.token, due.ticket_id
$$;

create function public.save_push_tickets(p_tokens text[], p_tickets text[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_devices d
  set ticket_id = t.ticket, ticket_at = now()
  from unnest(p_tokens, p_tickets) as t (token, ticket)
  where d.token = t.token
$$;

create function public.forget_push_devices(p_tokens text[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices where token = any (p_tokens)
$$;

revoke execute on function public.claim_push_messages(uuid[]), public.take_push_tickets(),
  public.save_push_tickets(text[], text[]), public.forget_push_devices(text[])
  from public, anon, authenticated;
grant execute on function public.claim_push_messages(uuid[]), public.take_push_tickets(),
  public.save_push_tickets(text[], text[]), public.forget_push_devices(text[])
  to service_role;

-- 5. Hands new rows to the Edge Function, only those of people with a phone. pg_net sends after the
-- transaction is saved, so nobody waits for it.
create function public.notifications_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_url text;
  v_secret text;
begin
  select array_agg(n.id) into v_ids
  from new_rows n
  where n.type in ('event_ended', 'cubemeet_started', 'cubemeet_created')
    and exists (select 1 from public.push_devices d where d.profile_id = n.user_id);

  if v_ids is null then
    return null;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_secret';
  if v_url is null or v_secret is null then
    return null;
  end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('ids', to_jsonb(v_ids)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
    timeout_milliseconds := 10000
  );
  return null;
exception when others then
  raise warning 'notifications_push: %', sqlerrm;
  return null;
end;
$$;

revoke execute on function public.notifications_push() from public, anon, authenticated;

create trigger notifications_push
  after insert on public.notifications
  referencing new table as new_rows
  for each statement execute function public.notifications_push();

-- 6. The functions that write the rows, and account deletion. Each is the version before it plus the
-- part for D19.
CREATE OR REPLACE FUNCTION public.start_cubemeet(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
  select p.profile_id, 'cubemeets', 'cubemeet_started', v_user, p_id
  from public.cubemeet_participants p
  join public.profiles pr on pr.id = p.profile_id and pr.deleted_at is null
  where p.cubemeet_id = p_id and p.profile_id <> v_user;

  return p_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_cubemeet_plan(p_id uuid, p_publish boolean, p_draft_step smallint, p_name text, p_description text, p_location_type text, p_venue text, p_address text, p_instructions text, p_platform text, p_link text, p_start_date date, p_start_time time without time zone, p_end_date date, p_end_time time without time zone, p_time_zone text, p_community_id uuid, p_events jsonb, p_kind text DEFAULT NULL::text, p_private boolean DEFAULT NULL::boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
  v_event jsonb;
  v_code text;
  v_format text;
  v_number bigint;
  v_setting jsonb;
  v_method text;
  v_value integer;
  v_spares integer;
begin
  if p_id is not null and not exists (
    select 1 from public.cubemeets
    where id = p_id and creator_id = (select auth.uid()) and status = 'draft'
  ) then
    raise exception 'draft_not_found';
  end if;

  -- Checks the sign-in, the fields and the community, and writes the Cubemeet.
  v_id := public.save_cubemeet(
    p_id, p_publish, p_draft_step, p_name, p_description, p_location_type, p_venue, p_address,
    p_instructions, p_platform, p_link, p_start_date, p_start_time, p_end_date, p_end_time,
    p_time_zone, p_community_id
  );

  if p_kind is not null then
    update public.cubemeets set kind = p_kind where id = v_id;
  end if;
  if p_private is not null then
    update public.cubemeets set is_private = p_private where id = v_id;
  end if;

  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'invalid_events';
  end if;

  -- A draft has no registrations or solves, so its events are simply replaced.
  delete from public.cubemeet_events where cubemeet_id = v_id;

  for v_event in select value from jsonb_array_elements(p_events) loop
    v_code := v_event ->> 'code';
    if not exists (select 1 from public.event_catalog where code = v_code and is_active)
      or exists (
        select 1 from public.cubemeet_events where cubemeet_id = v_id and event_code = v_code
      )
      or jsonb_typeof(v_event -> 'formats') is distinct from 'array' then
      raise exception 'invalid_events';
    end if;

    insert into public.cubemeet_events (cubemeet_id, event_code) values (v_id, v_code);

    for v_format, v_number in
      select value, ordinality
      from jsonb_array_elements_text(v_event -> 'formats') with ordinality
    loop
      if public.cubemeet_format_attempts(v_format) is null then
        raise exception 'invalid_format';
      end if;

      v_setting := v_event -> 'settings' -> (v_number - 1)::integer;
      v_method := coalesce(v_setting ->> 'method', 'all');
      v_value := case when v_method = 'all' then null else (v_setting ->> 'value')::integer end;
      v_spares := coalesce((v_setting ->> 'spares')::integer, 2);

      if v_method not in ('all', 'top_n', 'top_percent')
        or (v_method = 'top_n' and (v_value is null or v_value not between 1 and 999))
        or (v_method = 'top_percent' and (v_value is null or v_value not between 1 and 100)) then
        raise exception 'invalid_qualification';
      end if;
      if v_spares not between 0 and 5 then
        raise exception 'invalid_events';
      end if;

      insert into public.cubemeet_rounds (
        cubemeet_id, event_code, round_number, solve_format,
        qualify_method, qualify_value, spare_count
      )
      values (v_id, v_code, v_number, v_format, v_method, v_value, v_spares);
    end loop;
  end loop;

  -- Last, because is_private and the community are only settled above. A draft or a private one stays
  -- unannounced.
  perform public.announce_cubemeet(v_id);

  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.update_cubemeet(p_id uuid, p_name text, p_description text, p_location_type text, p_venue text, p_address text, p_instructions text, p_platform text, p_link text, p_start_date date, p_start_time time without time zone, p_end_date date, p_end_time time without time zone, p_time_zone text, p_community_id uuid, p_kind text DEFAULT NULL::text, p_private boolean DEFAULT NULL::boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
  v_community uuid;
  v_kind text;
  v_is_organizer boolean;
  v_was_private boolean;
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

  select creator_id, status, community_id, kind, public.cubemeet_private(is_private, community_id)
  into v_creator, v_status, v_community, v_kind, v_was_private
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

  if p_kind is not null and p_kind <> v_kind and v_status <> 'upcoming' then
    raise exception 'kind_locked';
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
      kind = coalesce(p_kind, v_kind),
      is_private = coalesce(p_private, is_private),
      updated_at = now()
  where id = p_id;

  if v_was_private then
    perform public.announce_cubemeet(p_id);
  end if;

  return p_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_account_data(p_user_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_avatar text;
  v_deleted timestamptz;
begin
  select avatar_path, deleted_at into v_avatar, v_deleted
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'account_not_found';
  end if;
  if v_deleted is not null then
    return null;
  end if;

  if exists (
    select 1 from public.cubemeets
    where creator_id = p_user_id and status in ('upcoming', 'ongoing')
  ) then
    raise exception 'owns_cubemeet';
  end if;

  -- Raises owns_community, which undoes everything.
  perform public.release_user_communities(p_user_id);
  perform public.release_user_social(p_user_id);

  delete from public.cubemeets where creator_id = p_user_id and status = 'draft';

  delete from public.cubemeet_round_overrides o
  using public.cubemeet_rounds r, public.cubemeets c
  where o.profile_id = p_user_id
    and r.id = o.round_id
    and c.id = r.cubemeet_id
    and c.status <> 'concluded';

  -- Cascades to event registrations, round entries and solves.
  delete from public.cubemeet_participants p
  using public.cubemeets c
  where p.profile_id = p_user_id and c.id = p.cubemeet_id and c.status <> 'concluded';

  delete from public.cubemeet_organizers o
  using public.cubemeets c
  where o.profile_id = p_user_id and c.id = o.cubemeet_id and c.status <> 'concluded';

  update public.cubemeet_ownership_offers
  set status = 'withdrawn', responded_at = now()
  where to_user_id = p_user_id and status = 'pending';

  delete from public.link_access where profile_id = p_user_id;
  delete from public.push_devices where profile_id = p_user_id;

  update public.feedback set screenshot_paths = '{}' where profile_id = p_user_id;

  update public.profiles
  set username = null,
      display_name = 'Deleted User',
      bio = null,
      avatar_path = null,
      deleted_at = now()
  where id = p_user_id;

  return v_avatar;
end;
$function$;
