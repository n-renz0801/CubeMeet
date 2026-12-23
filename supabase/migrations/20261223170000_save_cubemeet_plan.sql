-- The create flow saves events and rounds together with the Cubemeet (one transaction). Only new
-- Cubemeets and the caller's own drafts; published ones keep using the event and round functions.
create function public.save_cubemeet_plan(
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
      insert into public.cubemeet_rounds (cubemeet_id, event_code, round_number, solve_format)
      values (v_id, v_code, v_number, v_format);
    end loop;
  end loop;

  return v_id;
end;
$$;

revoke execute on function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid, jsonb
) from public, anon;
grant execute on function public.save_cubemeet_plan(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid, jsonb
) to authenticated;

-- The create flow has three steps now (0 details, 1 events and rounds, 2 review).
update public.cubemeets
set draft_step = case draft_step when 2 then 1 else 2 end
where draft_step >= 2;
