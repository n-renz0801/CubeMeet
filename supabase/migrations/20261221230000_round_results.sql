-- Phase 8 slice 8b: round results (PRD 9.4 to 9.7, 9.11, 10.1). Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9, bullet "Phase 8 plan and slice 8a rules" (the WCA
-- check of 1 Apr 2026). Owner decision (21 Dec 2026): results are COMPUTED ON READ from the solves,
-- so every correction recalculates by itself (no stored copy). Under the caller's own rights: a
-- round the caller cannot read has no rows.
-- WCA rules used: a +2 is added to the time; a time of 10 minutes or more is cut to whole seconds
-- (singles); an average or mean under 10 minutes is rounded to the nearest hundredth, from 10
-- minutes to the nearest whole second (half up); Best of X ranks by the best single; Mean of 3 and
-- Average of 5 rank by the result and break ties by the best single (a DNF result ties with other
-- DNF results the same way); identical results share a rank (1, 2, 2, 4). DNF and DNS are the worst
-- attempt; Average of 5 drops the best and the worst (one DNF or DNS counts as the worst, a second
-- one makes the average DNF); Mean of 3 with any DNF or DNS is DNF.
-- PRD 9.7: the average stays blank until all attempts are in; an incomplete result is listed but
-- not ranked. PRD 9.11: only the first N attempts of the format count, extra attempts are kept and
-- marked counted = false. My choices (unconfirmed): a person with no attempt that started (no
-- solves, or only DNS) is listed without a rank; a complete set of attempts of only DNF still
-- ranks (last); a deleted profile shows as "Deleted User".

create function public.list_round_results(p_round_id uuid)
returns table (
  profile_id uuid,
  display_name text,
  username text,
  avatar_path text,
  attempts jsonb,
  submitted integer,
  required integer,
  single_cs integer,
  average_cs integer,
  average_kind text,
  result_rank integer
)
language sql
stable
set search_path = ''
as $$
  with r as (
    select
      cr.solve_format as fmt,
      public.cubemeet_format_attempts(cr.solve_format)::integer as n
    from public.cubemeet_rounds cr
    where cr.id = p_round_id
  ),
  a as (
    select
      e.profile_id,
      s.attempt_number,
      s.result_kind,
      s.penalty,
      case when s.result_kind = 'time'
        then s.centiseconds + case s.penalty when 'plus2' then 200 else 0 end
      end as t
    from public.cubemeet_round_entries e
    left join public.cubemeet_solves s
      on s.round_id = e.round_id and s.profile_id = e.profile_id
    where e.round_id = p_round_id
  ),
  f as (
    select
      a.profile_id,
      a.attempt_number,
      a.result_kind,
      a.penalty,
      r.fmt,
      r.n,
      case when a.t is null then null when a.t >= 60000 then a.t - a.t % 100 else a.t end as cs,
      (a.attempt_number <= r.n) as counted
    from a
    cross join r
  ),
  per as (
    select
      f.profile_id,
      f.fmt,
      f.n,
      jsonb_agg(
        jsonb_build_object(
          'attempt', f.attempt_number,
          'kind', f.result_kind,
          'penalty', f.penalty,
          'cs', f.cs,
          'counted', f.counted
        )
        order by f.attempt_number
      ) filter (where f.attempt_number is not null) as attempts,
      (count(*) filter (where f.counted))::integer as submitted,
      min(f.cs) filter (where f.counted) as best,
      max(f.cs) filter (where f.counted) as worst,
      sum(f.cs) filter (where f.counted) as total,
      (count(*) filter (where f.counted and f.cs is null))::integer as bad,
      coalesce(bool_or(f.counted and f.result_kind <> 'dns'), false) as started
    from f
    group by f.profile_id, f.fmt, f.n
  ),
  calc as (
    select
      per.*,
      (per.submitted = per.n) as complete,
      (per.fmt in ('ao5', 'mo3') and per.submitted = per.n) as has_avg,
      case
        when per.fmt = 'ao5' and per.submitted = per.n then
          case
            when per.bad >= 2 then null
            else (per.total - per.best - case when per.bad = 0 then per.worst else 0 end)::numeric / 3
          end
        when per.fmt = 'mo3' and per.submitted = per.n then
          case when per.bad >= 1 then null else per.total::numeric / 3 end
      end as avg_raw
    from per
  ),
  keyed as (
    select
      c.*,
      case
        when c.avg_raw is null then null
        when c.avg_raw >= 60000 then (round(c.avg_raw / 100) * 100)::integer
        else round(c.avg_raw)::integer
      end as average_cs,
      case
        when not c.has_avg then null
        when c.avg_raw is null then 'dnf'
        else 'time'
      end as average_kind,
      (c.complete and c.started) as ranked
    from calc c
  ),
  keyed2 as (
    select
      k.*,
      case when k.fmt in ('ao5', 'mo3')
        then coalesce(k.average_cs, 2147483647)
        else coalesce(k.best, 2147483647)
      end as k1,
      case when k.fmt in ('ao5', 'mo3') then coalesce(k.best, 2147483647) else 0 end as k2
    from keyed k
  ),
  ranked as (
    select
      k.profile_id,
      (rank() over (order by k.k1, k.k2))::integer as rk
    from keyed2 k
    where k.ranked
  )
  select
    k.profile_id,
    coalesce(p.display_name, 'Deleted User'),
    p.username,
    p.avatar_path,
    coalesce(k.attempts, '[]'::jsonb),
    k.submitted,
    k.n,
    k.best,
    k.average_cs,
    k.average_kind,
    rk.rk
  from keyed2 k
  left join ranked rk on rk.profile_id = k.profile_id
  left join public.profiles p on p.id = k.profile_id
  order by
    rk.rk nulls last,
    (not k.started),
    k.best nulls last,
    lower(coalesce(p.display_name, 'Deleted User')),
    k.profile_id
$$;

revoke execute on function public.list_round_results(uuid) from public, anon;
grant execute on function public.list_round_results(uuid) to authenticated;
