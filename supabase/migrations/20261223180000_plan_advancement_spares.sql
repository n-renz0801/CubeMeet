-- The create flow also saves who advances from each round and how many spare scrambles it needs.
alter table public.cubemeet_rounds
  add column spare_count smallint not null default 2,
  add constraint cubemeet_rounds_spares_valid check (spare_count between 0 and 5);

-- Same signature as before. Each event may carry "settings", one object per format, in order:
-- {"method": "all" | "top_n" | "top_percent", "value": number or null, "spares": 0 to 5}.
create or replace function public.save_cubemeet_plan(
  p_id uuid,
  p_publish boolean,
  p_draft_step smallint,
  p_name text,
  p_description text,
  p_location_type text,
  p_venue text,
  p_address text,
  p_instructions text,
  p_platform text,
  p_link text,
  p_start_date date,
  p_start_time time,
  p_end_date date,
  p_end_time time,
  p_time_zone text,
  p_community_id uuid,
  p_events jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_event jsonb;
  v_code text;
  v_format text;
  v_number bigint;
  v_setting jsonb;
  v_method text;
  v_value integer;
  v_spares integer;
begin
  if p_id is not null and not exists (
    select 1 from public.cubemeets
    where id = p_id and creator_id = (select auth.uid()) and status = 'draft'
  ) then
    raise exception 'draft_not_found';
  end if;

  -- Checks the sign-in, the fields and the community, and writes the Cubemeet.
  v_id := public.save_cubemeet(
    p_id, p_publish, p_draft_step, p_name, p_description, p_location_type, p_venue, p_address,
    p_instructions, p_platform, p_link, p_start_date, p_start_time, p_end_date, p_end_time,
    p_time_zone, p_community_id
  );

  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'invalid_events';
  end if;

  -- A draft has no registrations or solves, so its events are simply replaced.
  delete from public.cubemeet_events where cubemeet_id = v_id;

  for v_event in select value from jsonb_array_elements(p_events) loop
    v_code := v_event ->> 'code';
    if not exists (select 1 from public.event_catalog where code = v_code and is_active)
      or exists (
        select 1 from public.cubemeet_events where cubemeet_id = v_id and event_code = v_code
      )
      or jsonb_typeof(v_event -> 'formats') is distinct from 'array' then
      raise exception 'invalid_events';
    end if;

    insert into public.cubemeet_events (cubemeet_id, event_code) values (v_id, v_code);

    for v_format, v_number in
      select value, ordinality
      from jsonb_array_elements_text(v_event -> 'formats') with ordinality
    loop
      if public.cubemeet_format_attempts(v_format) is null then
        raise exception 'invalid_format';
      end if;

      v_setting := v_event -> 'settings' -> (v_number - 1)::integer;
      v_method := coalesce(v_setting ->> 'method', 'all');
      v_value := case when v_method = 'all' then null else (v_setting ->> 'value')::integer end;
      v_spares := coalesce((v_setting ->> 'spares')::integer, 2);

      if v_method not in ('all', 'top_n', 'top_percent')
        or (v_method = 'top_n' and (v_value is null or v_value not between 1 and 999))
        or (v_method = 'top_percent' and (v_value is null or v_value not between 1 and 100)) then
        raise exception 'invalid_qualification';
      end if;
      if v_spares not between 0 and 5 then
        raise exception 'invalid_events';
      end if;

      insert into public.cubemeet_rounds (
        cubemeet_id, event_code, round_number, solve_format,
        qualify_method, qualify_value, spare_count
      )
      values (v_id, v_code, v_number, v_format, v_method, v_value, v_spares);
    end loop;
  end loop;

  return v_id;
end;
$$;
