-- D5: everyone in the Cubemeet enters, fixes and deletes times from the start of a round until the
-- Cubemeet is concluded, also in a Completed round and in an ended event (owner, 27 Dec 2026).
-- * Organizers reset a person or a round there too.
-- * Still for organizers only: DNS, reset, redo and removing people.
-- Every function keeps its signature and its grants. round_not_open now only means that the round
-- has not started; these functions no longer raise event_ended.

CREATE OR REPLACE FUNCTION public.cubemeet_solve_access(p_round_id uuid, p_profile_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_round_status text;
  v_status text;
  v_org boolean;
  v_part boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for share;

  if not found or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  v_org := exists (
    select 1 from public.cubemeet_organizers
    where cubemeet_id = v_cubemeet and profile_id = v_user
  );
  v_part := exists (
    select 1 from public.cubemeet_participants
    where cubemeet_id = v_cubemeet and profile_id = v_user
  );

  if not v_org and not v_part then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if v_status = 'upcoming' then
    raise exception 'cubemeet_not_started';
  end if;

  -- Read under the lock on the Cubemeet: an organizer may have just changed the round.
  select status into v_round_status
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  if v_round_status = 'upcoming' then
    raise exception 'round_not_open';
  end if;

  if not exists (
    select 1 from public.cubemeet_round_entries
    where round_id = p_round_id and profile_id = p_profile_id
  ) then
    raise exception 'not_in_round';
  end if;

  return v_org;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.reset_person_solves(p_round_id uuid, p_profile_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_cubemeet and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if not exists (
    select 1 from public.cubemeet_round_entries
    where round_id = p_round_id and profile_id = p_profile_id
  ) then
    raise exception 'not_in_round';
  end if;

  delete from public.cubemeet_solves
  where round_id = p_round_id and profile_id = p_profile_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.reset_round_solves(p_round_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id into v_cubemeet
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_cubemeet and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  delete from public.cubemeet_solves where round_id = p_round_id;
end;
$function$
;
