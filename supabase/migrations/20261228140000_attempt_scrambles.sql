-- D13: once a round has started, anyone in the Cubemeet (organizers and participants) sees the
-- scramble of any attempt they open, for themselves or for someone else, also one that is not solved
-- yet (owner, 27 Dec 2026). Before the start nobody sees any. Spares stay with the organizers
-- (list_round_scrambles). Other signed-in people still see only solved attempts of a Completed
-- round. The signature and the grants stay.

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
  where s.member or (s.status = 'completed' and s.done)
  order by 1
$function$
;
