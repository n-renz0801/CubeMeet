-- Scrambles are saved in one letter case, so the same scramble typed differently is a duplicate.
-- Kept in small letters: w (wide moves), the rotations x y z, and everything in Pyraminx (small
-- letters are tip moves there).
create function public.scramble_normalize(p_event text, p_body text)
returns text
language sql
immutable
set search_path = ''
as $$
  with c as (
    select btrim(regexp_replace(translate(coalesce(p_body, ''), chr(8217), ''''), '\s+', ' ', 'g')) as b
  )
  select case
    when p_event = 'pyram' then c.b
    when p_event = 'clock' then replace(upper(c.b), 'Y2', 'y2')
    when p_event in ('minx', 'skewb', 'fto', 'sq1') then upper(c.b)
    else translate(upper(c.b), 'WXYZ', 'wxyz')
  end
  from c
$$;

revoke execute on function public.scramble_normalize(text, text) from public, anon, authenticated;

-- Clean up what was saved before: drop later copies that differ only in case, then rewrite the rest.
delete from public.scrambles s
where exists (
  select 1 from public.scrambles o
  where o.seq < s.seq
    and public.scramble_normalize(o.event_code, o.body)
      = public.scramble_normalize(s.event_code, s.body)
);
update public.scrambles set body = public.scramble_normalize(event_code, body)
where body <> public.scramble_normalize(event_code, body);

create or replace function public.add_round_scrambles(p_round_id uuid, p_lines text[])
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
    v_body := public.scramble_normalize(v_event, v_raw);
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
