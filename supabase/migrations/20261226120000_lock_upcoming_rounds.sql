-- Nothing of a round can be used before the round starts (owner, 26 Dec 2026).
-- * A round starts only while its Cubemeet is Ongoing and every earlier round of the event is
--   Completed; a round cannot go back while a later one has started.
-- * Nobody, organizers included, records a solve in an Upcoming round or an Upcoming Cubemeet.
-- * Nobody, organizers included, reads a scramble of such a round. Organizers still get the rows
--   (without the scramble), so the app can say how many are ready.
-- Every function below keeps its signature and its grants. New error codes:
-- cubemeet_not_started, previous_round_not_completed, next_round_started.

CREATE OR REPLACE FUNCTION public.set_round_status(p_round_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_status text;
  v_event text;
  v_number smallint;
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

  if p_status is null or p_status not in ('upcoming', 'ongoing', 'completed') then
    raise exception 'invalid_round_status';
  end if;

  -- Read under the lock on the Cubemeet: another organizer may have just changed a round.
  select event_code, round_number into v_event, v_number
  from public.cubemeet_rounds
  where id = p_round_id;

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if p_status <> 'upcoming' then
    if v_status = 'upcoming' then
      raise exception 'cubemeet_not_started';
    end if;

    if exists (
      select 1 from public.cubemeet_rounds
      where cubemeet_id = v_cubemeet and event_code = v_event
        and round_number < v_number and status <> 'completed'
    ) then
      raise exception 'previous_round_not_completed';
    end if;
  end if;

  if p_status <> 'completed' and exists (
    select 1 from public.cubemeet_rounds
    where cubemeet_id = v_cubemeet and event_code = v_event
      and round_number > v_number and status <> 'upcoming'
  ) then
    raise exception 'next_round_started';
  end if;

  update public.cubemeet_rounds
  set status = p_status
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.cubemeet_solve_access(p_round_id uuid, p_profile_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_round_status text;
  v_status text;
  v_org boolean;
  v_part boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code, status into v_cubemeet, v_event, v_round_status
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;

  if v_round_status = 'upcoming' or (not v_org and v_round_status <> 'ongoing') then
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
$function$;

CREATE OR REPLACE FUNCTION public.list_round_scrambles(p_round_id uuid)
 RETURNS TABLE(scramble_id uuid, body text, attempt_number smallint, profile_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    s.id,
    case when r.status = 'upcoming' or c.status = 'upcoming' then null else s.body end,
    s.attempt_number,
    s.profile_id
  from public.scrambles s
  join public.cubemeet_rounds r on r.id = s.round_id
  join public.cubemeets c on c.id = r.cubemeet_id
  join public.cubemeet_organizers o
    on o.cubemeet_id = r.cubemeet_id and o.profile_id = (select auth.uid())
  where s.round_id = p_round_id and s.retired_at is null
  order by s.attempt_number nulls last, s.profile_id nulls first, s.seq
$function$;

CREATE OR REPLACE FUNCTION public.list_attempt_scrambles(p_round_id uuid, p_profile_id uuid)
 RETURNS TABLE(attempt_number smallint, body text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with ctx as (
    select
      r.id,
      r.status,
      public.cubemeet_format_attempts(r.solve_format) as attempts,
      (select auth.uid()) as me,
      exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = r.cubemeet_id and o.profile_id = (select auth.uid())
      ) as organizer
    from public.cubemeet_rounds r
    join public.cubemeets c on c.id = r.cubemeet_id
    where r.id = p_round_id and r.status <> 'upcoming' and c.status not in ('draft', 'upcoming')
  ),
  slots as (
    select
      x.*,
      a as slot,
      exists (
        select 1 from public.cubemeet_solves v
        where v.round_id = x.id and v.profile_id = p_profile_id and v.attempt_number = a
      ) as done
    from ctx x
    cross join lateral generate_series(1, x.attempts) a
  )
  select s.slot::smallint, sc.body
  from slots s
  cross join lateral (
    select q.body from public.scrambles q
    where q.round_id = s.id and q.attempt_number = s.slot and q.retired_at is null
      and (q.profile_id is null or q.profile_id = p_profile_id)
    order by q.profile_id nulls last
    limit 1
  ) sc
  where s.organizer
    or (s.status = 'completed' and s.done)
    or (
      s.me = p_profile_id
      and exists (
        select 1 from public.cubemeet_round_entries e
        where e.round_id = s.id and e.profile_id = s.me
      )
      and (
        s.done
        or (
          s.status = 'ongoing'
          and s.slot = (
            select min(g) from generate_series(1, s.attempts) g
            where not exists (
              select 1 from public.cubemeet_solves w
              where w.round_id = s.id and w.profile_id = s.me and w.attempt_number = g
            )
          )
        )
      )
    )
  order by 1
$function$;

-- People who have the page of an Ongoing Cubemeet open see at once that a round started or was
-- completed. The select policy of the table still limits what arrives.
alter publication supabase_realtime add table public.cubemeet_rounds;
