-- Phase 9 slice 9c (owner, 22 Dec 2026): advancement also counts incomplete results. Who qualifies
-- now follows the standing (list_round_standing): anyone with a successful solve is placed. This
-- replaces the "complete results only" rule. Same columns as before.
create or replace function public.list_round_advancement(p_round_id uuid)
returns table (
  profile_id uuid,
  qualifies boolean,
  override_kind text,
  suggested boolean,
  has_next boolean,
  in_next boolean,
  next_solves integer
)
language sql
stable
set search_path = ''
as $$
  with nxt as (
    select n.id
    from public.cubemeet_rounds n
    join public.cubemeet_rounds r
      on n.cubemeet_id = r.cubemeet_id
      and n.event_code = r.event_code
      and n.round_number = r.round_number + 1
    where r.id = p_round_id
  ),
  calc as (
    select
      l.profile_id,
      l.ordinality as position,
      s.live_rank,
      coalesce(s.live_qualifies, false) as qualifies
    from public.list_round_results(p_round_id) with ordinality as l
    left join public.list_round_standing(p_round_id) s on s.profile_id = l.profile_id
  )
  select
    c.profile_id,
    c.qualifies,
    o.kind,
    case o.kind
      when 'include' then true
      when 'exclude' then false
      else c.qualifies
    end,
    exists (select 1 from nxt),
    exists (
      select 1 from public.cubemeet_round_entries e
      join nxt on nxt.id = e.round_id
      where e.profile_id = c.profile_id
    ),
    (
      select count(*)::integer from public.cubemeet_solves x
      join nxt on nxt.id = x.round_id
      where x.profile_id = c.profile_id
    )
  from calc c
  left join public.cubemeet_round_overrides o
    on o.round_id = p_round_id and o.profile_id = c.profile_id
  order by c.live_rank nulls last, c.position
$$;
