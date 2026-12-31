-- D21: invitations to a Cubemeet, or to one of its events (R23, owner, 31 Dec 2026).
-- * Only organizers invite. The invited person says yes or no, in the bell or on the page.
-- * An invitation lets someone in when registration is closed, and opens a private Cubemeet while it
--   is open. It does not get past the limit of places.
-- * Yes to an event puts the person into the Cubemeet, the event and its Round 1 at once.
-- * Who joins another way has answered it. When the event ends, or the Cubemeet is finished, an open
--   invitation closes by itself.

-- 1. The notification. `event_code` is set when it is about an event.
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
      'cubemeet_created',
      'cubemeet_invitation_received'
    )
  );

-- 2. The invitations. Finished rows stay as history. Without an event it is for the whole Cubemeet.
create table public.cubemeet_invitations (
  id uuid primary key default gen_random_uuid(),
  cubemeet_id uuid not null references public.cubemeets (id) on delete cascade,
  event_code text,
  inviter_id uuid not null references public.profiles (id),
  invitee_id uuid not null references public.profiles (id),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint cubemeet_invitations_event_fkey
    foreign key (cubemeet_id, event_code)
    references public.cubemeet_events (cubemeet_id, event_code) on delete cascade,
  constraint cubemeet_invitations_status_valid
    check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  constraint cubemeet_invitations_not_self check (inviter_id <> invitee_id),
  constraint cubemeet_invitations_responded_matches
    check ((status = 'pending') = (responded_at is null))
);

create unique index cubemeet_invitations_one_pending_idx
  on public.cubemeet_invitations (cubemeet_id, invitee_id, event_code) nulls not distinct
  where status = 'pending';
create index cubemeet_invitations_invitee_id_idx on public.cubemeet_invitations (invitee_id);
create index cubemeet_invitations_inviter_id_idx on public.cubemeet_invitations (inviter_id);
create index cubemeet_invitations_event_idx
  on public.cubemeet_invitations (cubemeet_id, event_code);

alter table public.cubemeet_invitations enable row level security;
grant select on table public.cubemeet_invitations to authenticated;

create policy cubemeet_invitations_select_involved on public.cubemeet_invitations
  for select to authenticated
  using (
    invitee_id = (select auth.uid())
    or exists (
      select 1 from public.cubemeet_organizers o
      where o.cubemeet_id = cubemeet_invitations.cubemeet_id
        and o.profile_id = (select auth.uid())
    )
  );

-- 3. What the bell shows follows the invitation: an answer marks it as read, and one that was taken
-- back or closed is gone. Both were written in one transaction, so their times are equal.
create function public.cubemeet_invitation_settled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status <> 'pending' then
    return null;
  end if;

  if tg_op = 'UPDATE' and new.status in ('accepted', 'declined') then
    update public.notifications
    set read_at = coalesce(read_at, now())
    where user_id = old.invitee_id
      and cubemeet_id = old.cubemeet_id
      and type = 'cubemeet_invitation_received'
      and event_code is not distinct from old.event_code
      and created_at = old.created_at;
  elsif tg_op = 'DELETE' or new.status = 'withdrawn' then
    delete from public.notifications
    where user_id = old.invitee_id
      and cubemeet_id = old.cubemeet_id
      and type = 'cubemeet_invitation_received'
      and event_code is not distinct from old.event_code
      and created_at = old.created_at;
  end if;
  return null;
end;
$$;

create trigger cubemeet_invitation_settled
  after update of status or delete on public.cubemeet_invitations
  for each row execute function public.cubemeet_invitation_settled();

-- 4. Being in is the answer, whichever way someone came in.
create function public.cubemeet_invitation_joined()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text;
begin
  if tg_table_name = 'cubemeet_event_registrations' then
    v_event := new.event_code;
  end if;

  update public.cubemeet_invitations
  set status = 'accepted', responded_at = now()
  where cubemeet_id = new.cubemeet_id
    and invitee_id = new.profile_id
    and event_code is not distinct from v_event
    and status = 'pending';
  return null;
end;
$$;

create trigger cubemeet_invitation_joined
  after insert on public.cubemeet_participants
  for each row execute function public.cubemeet_invitation_joined();
create trigger cubemeet_invitation_joined
  after insert on public.cubemeet_event_registrations
  for each row execute function public.cubemeet_invitation_joined();

-- 5. Nobody can say yes any more once the event has ended or the Cubemeet is finished.
create function public.cubemeet_invitations_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'cubemeets' then
    update public.cubemeet_invitations
    set status = 'withdrawn', responded_at = now()
    where cubemeet_id = new.id and status = 'pending';
  else
    update public.cubemeet_invitations
    set status = 'withdrawn', responded_at = now()
    where cubemeet_id = new.cubemeet_id
      and event_code = new.event_code
      and status = 'pending';
  end if;
  return null;
end;
$$;

create trigger cubemeet_invitations_close
  after update of status on public.cubemeets
  for each row
  when (new.status = 'concluded' and old.status is distinct from new.status)
  execute function public.cubemeet_invitations_close();
create trigger cubemeet_invitations_close
  after update of ended_at on public.cubemeet_events
  for each row
  when (new.ended_at is not null and old.ended_at is null)
  execute function public.cubemeet_invitations_close();

-- 6. An open invitation opens a private Cubemeet.
create or replace function public.my_cubemeet_ids()
returns setof uuid
language sql
stable security definer
set search_path = ''
as $$
  select c.id from public.cubemeets c where c.creator_id = (select auth.uid())
  union
  select o.cubemeet_id from public.cubemeet_organizers o where o.profile_id = (select auth.uid())
  union
  select p.cubemeet_id from public.cubemeet_participants p where p.profile_id = (select auth.uid())
  union
  select f.cubemeet_id from public.cubemeet_ownership_offers f
  where f.to_user_id = (select auth.uid()) and f.status = 'pending'
  union
  select l.cubemeet_id from public.link_access l
  where l.profile_id = (select auth.uid()) and l.cubemeet_id is not null
  union
  select i.cubemeet_id from public.cubemeet_invitations i
  where i.invitee_id = (select auth.uid()) and i.status = 'pending'
$$;

-- 7. Inviting, for organizers.
create function public.invite_to_cubemeet(
  p_cubemeet_id uuid,
  p_user_id uuid,
  p_event_code text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_capacity integer;
  v_ended timestamptz;
  v_is_in boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  -- One at a time for a Cubemeet, so the most open ones and the places cannot be passed.
  select status, registration_capacity into v_status, v_capacity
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

  if p_user_id is null or p_user_id = v_user then
    raise exception 'cannot_invite_self';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and deleted_at is null) then
    raise exception 'user_not_found';
  end if;

  v_is_in := exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = p_user_id
  );

  if p_event_code is null then
    if v_is_in then
      raise exception 'already_registered';
    end if;
  else
    select ended_at into v_ended
    from public.cubemeet_events
    where cubemeet_id = p_cubemeet_id and event_code = p_event_code;

    if not found then
      raise exception 'invalid_events';
    end if;
    if v_ended is not null then
      raise exception 'event_ended';
    end if;
    if exists (
      select 1 from public.cubemeet_event_registrations
      where cubemeet_id = p_cubemeet_id
        and profile_id = p_user_id
        and event_code = p_event_code
    ) then
      raise exception 'already_registered';
    end if;
  end if;

  if exists (
    select 1 from public.cubemeet_invitations
    where cubemeet_id = p_cubemeet_id
      and invitee_id = p_user_id
      and event_code is not distinct from p_event_code
      and status = 'pending'
  ) then
    raise exception 'already_invited';
  end if;

  if not v_is_in and v_capacity is not null and (
    select count(*) from public.cubemeet_participants where cubemeet_id = p_cubemeet_id
  ) >= v_capacity then
    raise exception 'registration_full';
  end if;

  if (
    select count(*) from public.cubemeet_invitations
    where cubemeet_id = p_cubemeet_id and status = 'pending'
  ) >= 100 then
    raise exception 'too_many_pending';
  end if;

  insert into public.cubemeet_invitations (cubemeet_id, event_code, inviter_id, invitee_id)
  values (p_cubemeet_id, p_event_code, v_user, p_user_id);

  insert into public.notifications (user_id, category, type, actor_id, cubemeet_id, event_code)
  values (
    p_user_id, 'cubemeets', 'cubemeet_invitation_received', v_user, p_cubemeet_id, p_event_code
  );
end;
$$;

-- 8. Taking one back, for organizers.
create function public.withdraw_cubemeet_invitation(
  p_cubemeet_id uuid,
  p_user_id uuid,
  p_event_code text default null
)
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

  perform 1 from public.cubemeets where id = p_cubemeet_id for update;
  if not found or not exists (
    select 1 from public.cubemeet_organizers
    where cubemeet_id = p_cubemeet_id and profile_id = v_user
  ) then
    raise exception 'cubemeet_not_found';
  end if;

  update public.cubemeet_invitations
  set status = 'withdrawn', responded_at = now()
  where cubemeet_id = p_cubemeet_id
    and invitee_id = p_user_id
    and event_code is not distinct from p_event_code
    and status = 'pending';

  if not found then
    raise exception 'no_pending_invitation';
  end if;
end;
$$;

-- 9. The usual way in. Someone with an open invitation to the Cubemeet gets in when registration is
-- closed too, but not when it is full; the row of the invitation then says they are in.
CREATE OR REPLACE FUNCTION public.register_for_cubemeet(p_cubemeet_id uuid, p_event_codes text[] DEFAULT '{}'::text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_override text;
  v_deadline timestamptz;
  v_capacity integer;
  v_count bigint;
  v_state text;
  v_invited boolean;
  v_codes text[] := coalesce(p_event_codes, '{}');
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status, registration_override, registration_deadline, registration_capacity
  into v_status, v_override, v_deadline, v_capacity
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or v_status = 'draft' or not public.can_open_cubemeet(p_cubemeet_id) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status = 'concluded' then
    raise exception 'invalid_status';
  end if;

  if exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = v_user
  ) then
    raise exception 'already_registered';
  end if;

  select count(*) into v_count
  from public.cubemeet_participants
  where cubemeet_id = p_cubemeet_id;

  v_invited := exists (
    select 1 from public.cubemeet_invitations
    where cubemeet_id = p_cubemeet_id
      and invitee_id = v_user
      and event_code is null
      and status = 'pending'
  );
  v_state := public.cubemeet_registration_state(
    v_status,
    case when v_invited then 'open' else v_override end,
    v_deadline, v_capacity, v_count
  );

  if v_state = 'full' then
    raise exception 'registration_full';
  end if;
  if v_state <> 'open' then
    raise exception 'registration_closed';
  end if;

  if exists (
    select 1 from unnest(v_codes) as c(code)
    where not exists (
      select 1 from public.cubemeet_events e
      where e.cubemeet_id = p_cubemeet_id and e.event_code = c.code
    )
  ) then
    raise exception 'invalid_events';
  end if;

  -- An ended event with one round opens again for a latecomer; with more rounds it is too late.
  if exists (
    select 1 from public.cubemeet_events e
    where e.cubemeet_id = p_cubemeet_id and e.event_code = any (v_codes) and e.ended_at is not null
      and exists (
        select 1 from public.cubemeet_rounds l
        where l.cubemeet_id = e.cubemeet_id and l.event_code = e.event_code and l.round_number > 1
      )
  ) then
    raise exception 'event_ended';
  end if;

  insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (p_cubemeet_id, v_user);

  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  select distinct p_cubemeet_id, v_user, c.code
  from unnest(v_codes) as c(code);

  if not v_invited then
    insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
    values (v_user, 'cubemeets', 'registration_confirmed', null, p_cubemeet_id);
  end if;
end;
$function$;

-- 10. The answer. `p_event_code` says which invitation; `p_event_codes` are the events picked with a
-- yes to the Cubemeet.
create function public.respond_to_cubemeet_invitation(
  p_cubemeet_id uuid,
  p_accept boolean,
  p_event_code text default null,
  p_event_codes text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
  v_capacity integer;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;
  if p_accept is null then
    raise exception 'invalid_argument';
  end if;

  select status, registration_capacity into v_status, v_capacity
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found or not exists (
    select 1 from public.cubemeet_invitations
    where cubemeet_id = p_cubemeet_id
      and invitee_id = v_user
      and event_code is not distinct from p_event_code
      and status = 'pending'
  ) then
    raise exception 'no_pending_invitation';
  end if;

  if not p_accept then
    update public.cubemeet_invitations
    set status = 'declined', responded_at = now()
    where cubemeet_id = p_cubemeet_id
      and invitee_id = v_user
      and event_code is not distinct from p_event_code
      and status = 'pending';
    return;
  end if;

  -- The triggers of part 4 close the invitation.
  if p_event_code is null then
    perform public.register_for_cubemeet(p_cubemeet_id, p_event_codes);
    return;
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;
  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = p_cubemeet_id and event_code = p_event_code and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if not exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = p_cubemeet_id and profile_id = v_user
  ) then
    if v_capacity is not null and (
      select count(*) from public.cubemeet_participants where cubemeet_id = p_cubemeet_id
    ) >= v_capacity then
      raise exception 'registration_full';
    end if;
    insert into public.cubemeet_participants (cubemeet_id, profile_id)
    values (p_cubemeet_id, v_user);
  end if;

  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  values (p_cubemeet_id, v_user, p_event_code);
end;
$$;

revoke execute on function
  public.invite_to_cubemeet(uuid, uuid, text),
  public.withdraw_cubemeet_invitation(uuid, uuid, text),
  public.respond_to_cubemeet_invitation(uuid, boolean, text, text[])
from public, anon;
grant execute on function
  public.invite_to_cubemeet(uuid, uuid, text),
  public.withdraw_cubemeet_invitation(uuid, uuid, text),
  public.respond_to_cubemeet_invitation(uuid, boolean, text, text[])
to authenticated;
revoke execute on function
  public.cubemeet_invitation_settled(),
  public.cubemeet_invitation_joined(),
  public.cubemeet_invitations_close()
from public, anon, authenticated;

-- 11. On the phone: an invitation comes quietly and counts with the new Cubemeets, 4 a day together.
-- Also for a private one, which it opens.
create or replace function public.claim_push_messages(p_ids uuid[])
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
      and d.profile_id = n.user_id
      and (
        n.type = 'cubemeet_invitation_received'
        or (
          n.type = 'cubemeet_created'
          and not public.cubemeet_private(c.is_private, c.community_id)
        )
      )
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

create or replace function public.notifications_push()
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
  where n.type in (
      'event_ended', 'cubemeet_started', 'cubemeet_created', 'cubemeet_invitation_received'
    )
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

-- 12. Deleting an account closes the open invitations to that person.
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

  update public.cubemeet_invitations
  set status = 'withdrawn', responded_at = now()
  where invitee_id = p_user_id and status = 'pending';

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
