-- Phase 9 slice 9b: live standing of an Ongoing round, for display only (owner, 21 Dec 2026).
-- People with unfinished attempts are placed too, so the leaders show from the first solve.
-- Best-of formats use the best single. Mean of 3 and Average of 5 use the official average once
-- complete, else the mean of the times so far (a DNF average once a DNF can no longer be dropped).
-- Ties go to the best single. Advancement itself still counts complete results only
-- (list_round_advancement, PRD 9.7). Caller's rights.
create function public.list_round_standing(p_round_id uuid)
returns table (profile_id uuid, live_rank integer, live_qualifies boolean)
language sql
stable
set search_path = ''
as $$
  with r as (
    select solve_format as fmt, qualify_method, qualify_value
    from public.cubemeet_rounds
    where id = p_round_id
  ),
  res as (
    select l.profile_id, l.single_cs, l.average_cs, l.average_kind, l.attempts
    from public.list_round_results(p_round_id) l
    where l.single_cs is not null
  ),
  scored as (
    select
      res.profile_id,
      res.single_cs,
      case
        when r.fmt not in ('ao5', 'mo3') then res.single_cs
        when res.average_kind is not null then res.average_cs
        when (
          select count(*) from jsonb_array_elements(res.attempts) a
          where (a ->> 'counted')::boolean and a ->> 'cs' is null
        ) > case r.fmt when 'ao5' then 1 else 0 end then null
        else (
          select round(avg((a ->> 'cs')::integer))::integer
          from jsonb_array_elements(res.attempts) a
          where (a ->> 'counted')::boolean
        )
      end as score
    from res
    cross join r
  ),
  ranked as (
    select
      s.profile_id,
      (rank() over (order by s.score nulls last, s.single_cs))::integer as rk,
      (count(*) over ())::integer as total
    from scored s
  )
  select
    k.profile_id,
    k.rk,
    case r.qualify_method
      when 'all' then true
      when 'top_n' then k.rk <= r.qualify_value
      else k.rk <= greatest(1, k.total * r.qualify_value / 100)
    end
  from ranked k
  cross join r
$$;

revoke execute on function public.list_round_standing(uuid) from public, anon;
grant execute on function public.list_round_standing(uuid) to authenticated;
