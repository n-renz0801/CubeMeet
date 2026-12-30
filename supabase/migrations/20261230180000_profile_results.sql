-- D11 (approved 30 Dec 2026): the results of one person with the place in each round, for the Results
-- part of a profile (8.2). Read only, runs as the caller. No table and no data change.
--
-- One row per round of a finished Cubemeet the person has a time, DNF or DNS in. Newest Cubemeet first,
-- its last round first.
-- place is empty when the person did not do every attempt (list_round_results gives no rank then).
-- single_pr_attempt is the solve that was a personal best when it was set, average_pr says the same of
-- the average: better than everything before it. An equal time or a first result ever gets no mark,
-- the same rule as in list_round_records.
create function public.list_profile_results(p_profile_id uuid)
returns table (
  event_code text,
  event_name text,
  cubemeet_id uuid,
  cubemeet_name text,
  start_date date,
  held_at timestamptz,
  round_id uuid,
  round_number smallint,
  is_last_round boolean,
  solve_format text,
  place integer,
  single_cs integer,
  average_cs integer,
  average_kind text,
  attempts jsonb,
  single_pr_attempt smallint,
  average_pr boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with mine as (
    select
      r.event_code, ec.name as event_name, ec.sort_order,
      c.id as meet_id, c.name as meet_name, c.start_date,
      coalesce(c.starts_at, c.published_at) as held_at,
      r.id as round_id, r.round_number, r.solve_format,
      not exists (
        select 1 from public.cubemeet_rounds later
        where later.cubemeet_id = r.cubemeet_id and later.event_code = r.event_code
          and later.round_number > r.round_number
      ) as is_last_round,
      l.result_rank, l.single_cs, l.average_cs, l.average_kind, l.attempts
    from public.cubemeet_round_entries e
    join public.cubemeet_rounds r on r.id = e.round_id
    join public.cubemeets c on c.id = r.cubemeet_id
    join public.event_catalog ec on ec.code = r.event_code
    cross join lateral public.list_round_results(r.id) l
    where p_profile_id is not null
      and e.profile_id = p_profile_id
      and l.profile_id = p_profile_id
      and c.status = 'concluded'
      and l.submitted > 0
  ),
  compared as (
    select m.*,
      min(m.single_cs) over before as single_before,
      min(m.average_cs) over before as average_before
    from mine m
    window before as (
      partition by m.event_code
      order by m.held_at, m.meet_id, m.round_number
      rows between unbounded preceding and 1 preceding
    )
  )
  select
    x.event_code, x.event_name, x.meet_id, x.meet_name, x.start_date, x.held_at,
    x.round_id, x.round_number, x.is_last_round, x.solve_format,
    x.result_rank, x.single_cs, x.average_cs, x.average_kind, x.attempts,
    case when x.single_cs < x.single_before then (
      select min((a ->> 'attempt')::smallint)
      from jsonb_array_elements(x.attempts) a
      where (a ->> 'counted')::boolean and (a ->> 'cs')::integer = x.single_cs
    ) end,
    coalesce(x.average_cs < x.average_before, false)
  from compared x
  order by x.sort_order, x.held_at desc, x.meet_id, x.round_number desc
$$;

revoke execute on function public.list_profile_results(uuid) from public, anon;
grant execute on function public.list_profile_results(uuid) to authenticated;
