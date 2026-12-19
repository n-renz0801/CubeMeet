-- Phase 5 slice 2: edit a published Cubemeet (rules: docs/DECISIONS_AND_OPEN_ITEMS.md, section 9,
-- "Edit Cubemeet"). save_cubemeet only takes drafts; this function changes the details of an
-- Upcoming or Ongoing Cubemeet and leaves its status, published_at and draft_step alone.

-- Only the creator may call it (organizers come later), and only while the Cubemeet is Upcoming or
-- Ongoing. A missing Cubemeet, a draft, a Concluded one and one of someone else all raise
-- cubemeet_not_found. The name is required. The Cubemeet may stay in its current community even if
-- the caller no longer owns it (for example after an ownership transfer); moving it to another
-- community needs the caller to own that one. Returns the Cubemeet id.
create function public.update_cubemeet(
  p_id uuid,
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
  v_creator uuid;
  v_status text;
  v_community uuid;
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

  select creator_id, status, community_id into v_creator, v_status, v_community
  from public.cubemeets
  where id = p_id
  for update;

  if not found or v_creator <> v_user or v_status not in ('upcoming', 'ongoing') then
    raise exception 'cubemeet_not_found';
  end if;

  if v_name = '' then
    raise exception 'name_required';
  end if;

  if p_community_id is not null
    and p_community_id is distinct from v_community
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

  update public.cubemeets
  set name = v_name,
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
end;
$$;

revoke execute on function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid
) from public, anon;
grant execute on function public.update_cubemeet(
  uuid, text, text, text, text, text, text, text, text,
  date, time, date, time, text, uuid
) to authenticated;
