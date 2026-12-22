-- Phase 11 slice 11a: scrambles (PRD 11). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md, 9.7.
-- Every saved scramble is used up for good: rows are never deleted, and a removed round only clears
-- round_id. The app has no direct table access; everything goes through the functions below.

create table public.scrambles (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  event_code text not null references public.event_catalog (code),
  body text not null,
  round_id uuid references public.cubemeet_rounds (id) on delete set null,
  attempt_number smallint, -- null: a spare
  profile_id uuid references public.profiles (id), -- set: a redo for one person
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  constraint scrambles_body_unique unique (body),
  constraint scrambles_attempt_valid check (attempt_number between 1 and 5)
);

create index scrambles_round_idx on public.scrambles (round_id);
create unique index scrambles_shared_slot on public.scrambles (round_id, attempt_number)
  where profile_id is null and retired_at is null;
create unique index scrambles_person_slot
  on public.scrambles (round_id, attempt_number, profile_id)
  where profile_id is not null and retired_at is null;

alter table public.scrambles enable row level security;

-- A basic check that only the event's own notation is used.
create function public.scramble_is_valid(p_event text, p_body text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when length(p_body) not between 1 and 1000 then false
    when p_event = 'sq1' then p_body ~ '^[()0-9,/ -]+$' and position('/' in p_body) > 0
    else not exists (
      select 1
      from unnest(string_to_array(p_body, ' ')) as t(token)
      where t.token !~ case p_event
        when 'minx' then '^([RD](\+\+|--)|U''?)$'
        when 'pyram' then '^[URLBurlb]''?$'
        when 'skewb' then '^[RULB]''?$'
        when 'clock' then '^((UR|DR|DL|UL|ALL|U|R|D|L)([0-6][+-])?|y2)$'
        when 'fto' then '^(BR|BL|U|F|R|L|D|B)''?$'
        else '^([23]?[URFDLB]w?|[urfdlbxyzMES])(2|'')?$'
      end
    )
  end
$$;

revoke execute on function public.scramble_is_valid(text, text) from public, anon, authenticated;

-- Organizer check shared by the functions below. Locks the Cubemeet.
create function public.cubemeet_scramble_access(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code into v_cubemeet, v_event
  from public.cubemeet_rounds where id = p_round_id;
  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status from public.cubemeets where id = v_cubemeet for update;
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

  if exists (
    select 1 from public.cubemeet_events
    where cubemeet_id = v_cubemeet and event_code = v_event and ended_at is not null
  ) then
    raise exception 'event_ended';
  end if;
end;
$$;

revoke execute on function public.cubemeet_scramble_access(uuid)
  from public, anon, authenticated;

-- Paste a list: each line fills the next empty attempt that has no time yet, the rest are spares.
-- One bad or used line saves nothing. Errors end in the line number.
create function public.add_round_scrambles(p_round_id uuid, p_lines text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text;
  v_attempts smallint;
  v_slot smallint;
  v_body text;
  v_line integer := 0;
  v_saved integer := 0;
  v_raw text;
begin
  perform public.cubemeet_scramble_access(p_round_id);

  if p_lines is null or cardinality(p_lines) > 100 then
    raise exception 'no_scrambles';
  end if;

  select event_code, public.cubemeet_format_attempts(solve_format) into v_event, v_attempts
  from public.cubemeet_rounds where id = p_round_id;

  foreach v_raw in array p_lines loop
    v_line := v_line + 1;
    v_body := btrim(regexp_replace(translate(coalesce(v_raw, ''), chr(8217), ''''), '\s+', ' ', 'g'));
    continue when v_body = '';

    if not public.scramble_is_valid(v_event, v_body) then
      raise exception 'invalid_scramble:%', v_line;
    end if;

    select min(a)::smallint into v_slot
    from generate_series(1, v_attempts) a
    where not exists (
        select 1 from public.scrambles
        where round_id = p_round_id and attempt_number = a
          and profile_id is null and retired_at is null
      )
      and not exists (
        select 1 from public.cubemeet_solves
        where round_id = p_round_id and attempt_number = a
      );

    insert into public.scrambles (event_code, body, round_id, attempt_number)
    values (v_event, v_body, p_round_id, v_slot)
    on conflict (body) do nothing;
    if not found then
      raise exception 'scramble_used:%', v_line;
    end if;
    v_saved := v_saved + 1;
  end loop;

  if v_saved = 0 then
    raise exception 'no_scrambles';
  end if;
end;
$$;

-- Replace an attempt's scramble for everyone with the next spare, before anyone has a time on it.
create function public.replace_round_scramble(p_round_id uuid, p_attempt integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spare uuid;
begin
  perform public.cubemeet_scramble_access(p_round_id);

  if exists (
    select 1 from public.cubemeet_solves
    where round_id = p_round_id and attempt_number = p_attempt
  ) then
    raise exception 'attempt_has_time';
  end if;

  select id into v_spare from public.scrambles
  where round_id = p_round_id and attempt_number is null and retired_at is null
  order by seq limit 1;
  if not found then
    raise exception 'no_spare';
  end if;

  update public.scrambles set retired_at = now()
  where round_id = p_round_id and attempt_number = p_attempt
    and profile_id is null and retired_at is null;
  if not found then
    raise exception 'scramble_not_found';
  end if;

  update public.scrambles set attempt_number = p_attempt where id = v_spare;
end;
$$;

-- A redo for one person: the next spare becomes their scramble for that attempt. Their old time
-- must be deleted first.
create function public.give_redo_scramble(p_round_id uuid, p_profile_id uuid, p_attempt integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spare uuid;
begin
  perform public.cubemeet_scramble_access(p_round_id);

  if not exists (
    select 1 from public.cubemeet_round_entries
    where round_id = p_round_id and profile_id = p_profile_id
  ) then
    raise exception 'not_in_round';
  end if;

  if p_attempt is null or p_attempt not between 1 and (
    select public.cubemeet_format_attempts(solve_format)
    from public.cubemeet_rounds where id = p_round_id
  ) then
    raise exception 'invalid_attempt';
  end if;

  if exists (
    select 1 from public.cubemeet_solves
    where round_id = p_round_id and profile_id = p_profile_id and attempt_number = p_attempt
  ) then
    raise exception 'attempt_has_time';
  end if;

  select id into v_spare from public.scrambles
  where round_id = p_round_id and attempt_number is null and retired_at is null
  order by seq limit 1;
  if not found then
    raise exception 'no_spare';
  end if;

  update public.scrambles set retired_at = now()
  where round_id = p_round_id and attempt_number = p_attempt
    and profile_id = p_profile_id and retired_at is null;

  update public.scrambles set attempt_number = p_attempt, profile_id = p_profile_id
  where id = v_spare;
end;
$$;

-- Everything still in play for a round, for organizers only (others get no rows).
create function public.list_round_scrambles(p_round_id uuid)
returns table (scramble_id uuid, body text, attempt_number smallint, profile_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.body, s.attempt_number, s.profile_id
  from public.scrambles s
  join public.cubemeet_rounds r on r.id = s.round_id
  join public.cubemeet_organizers o
    on o.cubemeet_id = r.cubemeet_id and o.profile_id = (select auth.uid())
  where s.round_id = p_round_id and s.retired_at is null
  order by s.attempt_number nulls last, s.profile_id nulls first, s.seq
$$;

-- The scrambles the caller may see for one person's card. Organizers: all attempts. Others: their
-- own solved attempts, plus their next one while the round is Ongoing; once the round is Completed,
-- the solved attempts of anyone.
create function public.list_attempt_scrambles(p_round_id uuid, p_profile_id uuid)
returns table (attempt_number smallint, body text)
language sql
stable
security definer
set search_path = ''
as $$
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
    where r.id = p_round_id and c.status <> 'draft'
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
$$;

revoke execute on function public.add_round_scrambles(uuid, text[]) from public, anon;
revoke execute on function public.replace_round_scramble(uuid, integer) from public, anon;
revoke execute on function public.give_redo_scramble(uuid, uuid, integer) from public, anon;
revoke execute on function public.list_round_scrambles(uuid) from public, anon;
revoke execute on function public.list_attempt_scrambles(uuid, uuid) from public, anon;
grant execute on function public.add_round_scrambles(uuid, text[]) to authenticated;
grant execute on function public.replace_round_scramble(uuid, integer) to authenticated;
grant execute on function public.give_redo_scramble(uuid, uuid, integer) to authenticated;
grant execute on function public.list_round_scrambles(uuid) to authenticated;
grant execute on function public.list_attempt_scrambles(uuid, uuid) to authenticated;
