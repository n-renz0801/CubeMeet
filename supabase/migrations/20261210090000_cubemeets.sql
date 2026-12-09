-- Phase 5 slice 1: Cubemeets and drafts (rules: docs/DECISIONS_AND_OPEN_ITEMS.md, section 9).
-- ONE table holds drafts and published Cubemeets, told apart by `status`. A draft keeps its id when
-- it is published. `updated_at` is the "Last saved" time shown on drafts.

create table public.cubemeets (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id),
  status text not null default 'draft',
  name text not null default '',
  description text,
  location_type text not null default 'none',
  venue text,
  address text,
  instructions text,
  platform text,
  link text,
  -- Dates as typed on screen 04: clock readings in `time_zone`, every part optional.
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text not null default 'UTC',
  -- Exact UTC moments, filled by a trigger when a date and a time are both present.
  starts_at timestamptz,
  ends_at timestamptz,
  -- No community means "Independent". Deleting a community deletes its Cubemeets (owner choice).
  community_id uuid references public.communities (id) on delete cascade,
  -- The step to resume at (0 Basic Details to 3 Review); only meaningful for drafts.
  draft_step smallint not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cubemeets_status_valid
    check (status in ('draft', 'upcoming', 'ongoing', 'concluded')),
  constraint cubemeets_published_at_matches check ((status = 'draft') = (published_at is null)),
  constraint cubemeets_name_valid check (name = btrim(name) and char_length(name) <= 100),
  constraint cubemeets_name_required check (status = 'draft' or char_length(name) >= 1),
  constraint cubemeets_description_length
    check (description is null or char_length(description) <= 500),
  constraint cubemeets_location_type_valid check (location_type in ('physical', 'online', 'none')),
  constraint cubemeets_venue_length check (venue is null or char_length(venue) <= 100),
  constraint cubemeets_address_length check (address is null or char_length(address) <= 200),
  constraint cubemeets_instructions_length
    check (instructions is null or char_length(instructions) <= 500),
  constraint cubemeets_platform_length check (platform is null or char_length(platform) <= 50),
  constraint cubemeets_link_valid check (
    link is null
    or (
      char_length(link) <= 300
      and link ~* '^https://[^[:space:]/]+\.[^[:space:]/]+[^[:space:]]*$'
    )
  ),
  -- Only the fields of the chosen location type may hold a value.
  constraint cubemeets_location_fields_match check (
    (location_type = 'physical' and platform is null and link is null)
    or (location_type = 'online' and venue is null and address is null and instructions is null)
    or (
      location_type = 'none'
      and venue is null and address is null and instructions is null
      and platform is null and link is null
    )
  ),
  constraint cubemeets_time_zone_length check (char_length(time_zone) between 1 and 64),
  -- The end must be after the start (compared as clock readings in the same zone).
  constraint cubemeets_dates_order check (
    start_date is null
    or end_date is null
    or end_date > start_date
    or (
      end_date = start_date
      and (start_time is null or end_time is null or end_time > start_time)
    )
  ),
  constraint cubemeets_draft_step_valid check (draft_step between 0 and 3)
);

create index cubemeets_creator_id_idx on public.cubemeets (creator_id);
create index cubemeets_community_id_idx on public.cubemeets (community_id);

-- Checks the time zone name against Postgres' own list and fills the UTC moments.
create function public.cubemeets_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.time_zone) then
    raise exception 'invalid_time_zone';
  end if;

  new.starts_at := case
    when new.start_date is not null and new.start_time is not null
      then (new.start_date + new.start_time) at time zone new.time_zone
  end;
  new.ends_at := case
    when new.end_date is not null and new.end_time is not null
      then (new.end_date + new.end_time) at time zone new.time_zone
  end;

  return new;
end;
$$;

revoke execute on function public.cubemeets_before_write() from public, anon, authenticated;

create trigger cubemeets_before_write
  before insert or update on public.cubemeets
  for each row execute function public.cubemeets_before_write();

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users; writes only through the
-- functions below. A draft can be read only by its creator.
alter table public.cubemeets enable row level security;

grant select on table public.cubemeets to authenticated;

create policy "cubemeets_select_authenticated"
  on public.cubemeets
  for select
  to authenticated
  using (status <> 'draft' or creator_id = (select auth.uid()));

-- Create a draft (p_id null) or save an existing draft of the caller. With p_publish true the
-- Cubemeet goes live as Upcoming. Only a name is required to publish. A Cubemeet may only join a
-- community the caller owns. Returns the Cubemeet id.
create function public.save_cubemeet(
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
  p_community_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
  v_creator uuid;
  v_status text;
  v_publish boolean := coalesce(p_publish, false);
  v_name text := btrim(coalesce(p_name, ''));
  v_type text := coalesce(p_location_type, 'none');
  v_venue text := nullif(btrim(coalesce(p_venue, '')), '');
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_instructions text := nullif(btrim(coalesce(p_instructions, '')), '');
  v_platform text := nullif(btrim(coalesce(p_platform, '')), '');
  v_link text := nullif(btrim(coalesce(p_link, '')), '');
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  if v_publish and v_name = '' then
    raise exception 'name_required';
  end if;

  if p_community_id is not null
    and not exists (
      select 1 from public.communities where id = p_community_id and owner_id = v_user
    ) then
    raise exception 'not_community_owner';
  end if;

  -- Keep only the fields of the chosen location type.
  if v_type <> 'physical' then
    v_venue := null;
    v_address := null;
    v_instructions := null;
  end if;
  if v_type <> 'online' then
    v_platform := null;
    v_link := null;
  end if;

  if p_id is not null then
    select creator_id, status into v_creator, v_status
    from public.cubemeets
    where id = p_id
    for update;

    if not found or v_creator <> v_user or v_status <> 'draft' then
      raise exception 'draft_not_found';
    end if;

    update public.cubemeets
    set status = case when v_publish then 'upcoming' else 'draft' end,
        published_at = case when v_publish then now() end,
        draft_step = coalesce(p_draft_step, draft_step),
        name = v_name,
        description = nullif(btrim(coalesce(p_description, '')), ''),
        location_type = v_type,
        venue = v_venue,
        address = v_address,
        instructions = v_instructions,
        platform = v_platform,
        link = v_link,
        start_date = p_start_date,
        start_time = p_start_time,
        end_date = p_end_date,
        end_time = p_end_time,
        time_zone = coalesce(nullif(btrim(coalesce(p_time_zone, '')), ''), 'UTC'),
        community_id = p_community_id,
        updated_at = now()
    where id = p_id;

    return p_id;
  end if;

  insert into public.cubemeets (
    creator_id, status, published_at, draft_step, name, description, location_type, venue,
    address, instructions, platform, link, start_date, start_time, end_date, end_time,
    time_zone, community_id
  )
  values (
    v_user,
    case when v_publish then 'upcoming' else 'draft' end,
    case when v_publish then now() end,
    coalesce(p_draft_step, 0),
    v_name,
    nullif(btrim(coalesce(p_description, '')), ''),
    v_type,
    v_venue,
    v_address,
    v_instructions,
    v_platform,
    v_link,
    p_start_date,
    p_start_time,
    p_end_date,
    p_end_time,
    coalesce(nullif(btrim(coalesce(p_time_zone, '')), ''), 'UTC'),
    p_community_id
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Delete a draft for good (no undo). Only its creator can, and only while it is a draft.
create function public.delete_cubemeet_draft(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  delete from public.cubemeets
  where id = p_id and creator_id = v_user and status = 'draft';

  if not found then
    raise exception 'draft_not_found';
  end if;
end;
$$;

revoke execute on function public.save_cubemeet(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid
) from public, anon;
grant execute on function public.save_cubemeet(
  uuid, boolean, smallint, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid
) to authenticated;

revoke execute on function public.delete_cubemeet_draft(uuid) from public, anon;
grant execute on function public.delete_cubemeet_draft(uuid) to authenticated;
