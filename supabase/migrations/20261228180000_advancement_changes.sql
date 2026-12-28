-- D7: a result that changes after the next round has started can give someone else a place (4.17).
-- list_advancement_changes names who should come in and who would go out; an empty list means that
-- nothing has to be decided. Choices made by hand are respected: only people who got their place
-- after the list was saved or kept count.
-- "Keep" is keep_advancement. "Swap" is confirm_advancement with the new list; next_solves is what
-- it deletes (4.18).

create function public.list_advancement_changes(p_round_id uuid)
returns table (profile_id uuid, change text, next_solves integer)
language sql
stable
set search_path = ''
as $$
  with r as (
    select cur.advancement_qualified
    from public.cubemeet_rounds cur
    join public.cubemeet_rounds nxt
      on nxt.cubemeet_id = cur.cubemeet_id
      and nxt.event_code = cur.event_code
      and nxt.round_number = cur.round_number + 1
    where cur.id = p_round_id
      and cur.status = 'completed'
      and nxt.status <> 'upcoming'
      and cur.advancement_confirmed_at is not null
      and cur.advancement_qualified is not null
  ),
  people as (
    select l.*
    from r
    cross join public.list_round_advancement(p_round_id) with ordinality
      as l(profile_id, qualifies, override_kind, suggested, has_next, in_next, next_solves, place)
  ),
  comes_in as (
    select p.*
    from people p
    cross join r
    where p.qualifies and not p.in_next and p.profile_id <> all (r.advancement_qualified)
  ),
  goes_out as (
    -- One for each who comes in, and nobody when a tie added the place.
    select p.*
    from people p
    where p.in_next and not p.qualifies
    order by p.place desc
    limit (
      select least(
        (select count(*) from comes_in),
        greatest(0,
          (select count(*) from people where in_next)
          + (select count(*) from comes_in)
          - (select count(*) from people where qualifies))
      )
    )
  )
  select i.profile_id, 'in', i.next_solves from comes_in i
  union all
  select o.profile_id, 'out', o.next_solves from goes_out o
  where exists (select 1 from comes_in)
$$;

revoke execute on function public.list_advancement_changes(uuid) from public, anon;
grant execute on function public.list_advancement_changes(uuid) to authenticated;

create function public.keep_advancement(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_round public.cubemeet_rounds%rowtype;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select * into v_round from public.cubemeet_rounds where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_round.cubemeet_id
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_round.cubemeet_id and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status <> 'ongoing' then
    raise exception 'invalid_status';
  end if;

  update public.cubemeet_rounds
  set advancement_qualified = array(
    select a.profile_id from public.list_round_advancement(p_round_id) a where a.qualifies
  )
  where id = p_round_id and advancement_confirmed_at is not null;

  if not found then
    raise exception 'not_confirmed';
  end if;
end;
$$;

revoke execute on function public.keep_advancement(uuid) from public, anon;
grant execute on function public.keep_advancement(uuid) to authenticated;
