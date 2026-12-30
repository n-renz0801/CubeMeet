-- D15: attempts go in order (owner, 30 Dec 2026). The next one opens when every attempt before it
-- has a result: a time, a DNF or a DNS. Changing a saved result is always allowed, so a person whose
-- times already have a gap keeps them and fills the gap first. delete_solve stays as it is: the
-- attempt it empties becomes the next one. Signatures and grants stay.

-- Extra error: earlier_attempt_empty (a new result while an attempt before it has none).
create or replace function public.save_solve(
  p_round_id uuid,
  p_profile_id uuid,
  p_attempt integer,
  p_kind text,
  p_centiseconds integer default null,
  p_penalty text default 'none'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org boolean;
  v_format text;
  v_saved text;
  v_time integer := p_centiseconds;
  v_penalty text := p_penalty;
begin
  v_org := public.cubemeet_solve_access(p_round_id, p_profile_id);

  select solve_format into v_format
  from public.cubemeet_rounds
  where id = p_round_id;

  if p_attempt is null
    or p_attempt < 1
    or p_attempt > public.cubemeet_format_attempts(v_format) then
    raise exception 'invalid_attempt';
  end if;

  if p_kind is null or p_kind not in ('time', 'dnf', 'dns') then
    raise exception 'invalid_kind';
  end if;

  -- Empty when this attempt has no result yet.
  select result_kind into v_saved
  from public.cubemeet_solves
  where round_id = p_round_id and profile_id = p_profile_id and attempt_number = p_attempt;

  if not v_org and (p_kind = 'dns' or v_saved = 'dns') then
    raise exception 'not_allowed';
  end if;

  if p_kind = 'time' then
    if v_time is null or v_time < 1 or v_time > 8639999 then
      raise exception 'invalid_time';
    end if;
    if v_penalty is null or v_penalty not in ('none', 'plus2') then
      raise exception 'invalid_penalty';
    end if;
  else
    v_time := null;
    v_penalty := 'none';
  end if;

  if v_saved is null and (
    select count(*) from public.cubemeet_solves
    where round_id = p_round_id and profile_id = p_profile_id and attempt_number < p_attempt
  ) < p_attempt - 1 then
    raise exception 'earlier_attempt_empty';
  end if;

  insert into public.cubemeet_solves
    (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
  values (p_round_id, p_profile_id, p_attempt, p_kind, v_time, v_penalty)
  on conflict (round_id, profile_id, attempt_number) do update
  set result_kind = excluded.result_kind,
      centiseconds = excluded.centiseconds,
      penalty = excluded.penalty,
      updated_at = now();
end;
$$;

-- In a live round people in the Cubemeet see the scrambles of the attempts a person solved and of
-- their next one, for themselves and for others. A finished round still shows them all, and other
-- signed-in people still see only the solved ones of a finished round.
create or replace function public.list_attempt_scrambles(p_round_id uuid, p_profile_id uuid)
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
      exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = r.cubemeet_id and o.profile_id = (select auth.uid())
      ) or exists (
        select 1 from public.cubemeet_participants p
        where p.cubemeet_id = r.cubemeet_id and p.profile_id = (select auth.uid())
      ) as member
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
  ),
  ordered as (
    select s.*, min(s.slot) filter (where not s.done) over () as next_slot
    from slots s
  )
  select s.slot::smallint, sc.body
  from ordered s
  cross join lateral (
    select q.body from public.scrambles q
    where q.round_id = s.id and q.attempt_number = s.slot and q.retired_at is null
      and (q.profile_id is null or q.profile_id = p_profile_id)
    order by q.profile_id nulls last
    limit 1
  ) sc
  where (s.member and (s.status = 'completed' or s.done or s.slot = s.next_slot))
    or (s.status = 'completed' and s.done)
  order by 1
$$;
