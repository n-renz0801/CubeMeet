-- D8: the marks next to the times of a round (4.2): "personal" for a personal best, "community" for
-- a community record, and only that one when it is both. They compare with the finished Cubemeets
-- and with the earlier rounds of this event here. The round of a finished Cubemeet compares with
-- what was there before it.
-- An equal time gets no mark (the record stays with the earlier one), nor does a first result ever.
-- People who share the best time of the round share the crown.
-- attempt_number is the solve that carries the mark, null for an average.

create function public.list_round_records(p_round_id uuid)
returns table (
  profile_id uuid, record_type text, attempt_number smallint, value_cs integer, mark text
)
language sql
stable
set search_path = ''
as $$
  with here as (
    select r.id, r.cubemeet_id, r.event_code, r.round_number, c.community_id, c.status,
      coalesce(c.starts_at, c.published_at) as held_at
    from public.cubemeet_rounds r
    join public.cubemeets c on c.id = r.cubemeet_id
    where r.id = p_round_id
  ),
  results as (
    select l.*, case when l.average_kind = 'time' then l.average_cs end as average_time
    from public.list_round_results(p_round_id) l
  ),
  now_here as (
    select x.profile_id, k.record_type, k.value_cs,
      case when k.record_type = 'single' then (
        select min((a ->> 'attempt')::smallint)
        from jsonb_array_elements(x.attempts) a
        where (a ->> 'counted')::boolean and (a ->> 'cs')::integer = x.single_cs
      ) end as attempt_number
    from results x
    cross join lateral (
      values ('single', x.single_cs), ('average', x.average_time)
    ) as k(record_type, value_cs)
    where k.value_cs is not null
  ),
  earlier_rounds as (
    select r.id, (c.community_id = h.community_id) is true as same_community
    from here h
    join public.cubemeet_rounds r on r.event_code = h.event_code
    join public.cubemeets c on c.id = r.cubemeet_id
    where (r.cubemeet_id = h.cubemeet_id and r.round_number < h.round_number)
      or (
        c.id <> h.cubemeet_id
        and c.status = 'concluded'
        and (h.status <> 'concluded' or coalesce(c.starts_at, c.published_at) < h.held_at)
        and (
          c.community_id = h.community_id
          or exists (
            select 1
            from public.cubemeet_round_entries e
            join results x on x.profile_id = e.profile_id
            where e.round_id = r.id
          )
        )
      )
  ),
  before as (
    select l.profile_id, k.record_type, k.value_cs, r.same_community
    from earlier_rounds r
    cross join lateral public.list_round_results(r.id) l
    cross join lateral (
      values
        ('single', l.single_cs),
        ('average', case when l.average_kind = 'time' then l.average_cs end)
    ) as k(record_type, value_cs)
    where k.value_cs is not null
  ),
  compared as (
    select n.*,
      min(n.value_cs) over (partition by n.record_type) as best_here,
      (
        select min(b.value_cs) from before b
        where b.record_type = n.record_type and b.profile_id = n.profile_id
      ) as own_best,
      (
        select min(b.value_cs) from before b
        where b.record_type = n.record_type and b.same_community
      ) as community_best
    from now_here n
  )
  select m.profile_id, m.record_type, m.attempt_number, m.value_cs, m.mark
  from (
    select x.*,
      case
        when x.value_cs = x.best_here and x.value_cs < x.community_best then 'community'
        when x.value_cs < x.own_best then 'personal'
      end as mark
    from compared x
  ) m
  where m.mark is not null
  order by (m.record_type = 'average'), m.value_cs, m.profile_id
$$;

revoke execute on function public.list_round_records(uuid) from public, anon;
grant execute on function public.list_round_records(uuid) to authenticated;
