-- D18 (approved 31 Dec 2026): getting, renewing, opening and previewing a link to a private Cubemeet
-- or community. Public ones need no code: their link is the address of their page.
-- The tables share_links and link_access came with D17 and stay reachable through functions only.

-- 1. Who may share. Raises when the person may not; answers the same for something that isn't there.
-- Locks the Cubemeet or community, so it can't change while its link is made.
create function public.check_can_share(p_cubemeet_id uuid, p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_private boolean;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  if num_nonnulls(p_cubemeet_id, p_community_id) <> 1 then
    raise exception 'invalid_target';
  end if;

  if p_cubemeet_id is not null then
    select public.cubemeet_private(c.is_private, c.community_id) into v_private
    from public.cubemeets c
    where c.id = p_cubemeet_id
      and c.status <> 'draft'
      and exists (
        select 1 from public.cubemeet_organizers o
        where o.cubemeet_id = c.id and o.profile_id = v_user
      )
    for share of c;

    if not found then
      raise exception 'cubemeet_not_found';
    end if;
  else
    select c.membership_type = 'private' into v_private
    from public.communities c
    where c.id = p_community_id and c.owner_id = v_user
    for share of c;

    if not found then
      raise exception 'community_not_found';
    end if;
  end if;

  if not v_private then
    raise exception 'not_private';
  end if;
end;
$$;

-- 96 random bits, only letters and digits so that chat apps don't cut the address short.
create function public.new_share_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select encode(extensions.gen_random_bytes(12), 'hex')
$$;

revoke execute on function public.check_can_share(uuid, uuid), public.new_share_code()
from public, anon, authenticated;

-- 2. The code, made the first time somebody asks for it.
create function public.get_share_link(
  p_cubemeet_id uuid default null,
  p_community_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  perform public.check_can_share(p_cubemeet_id, p_community_id);

  insert into public.share_links (code, cubemeet_id, community_id)
  values (public.new_share_code(), p_cubemeet_id, p_community_id)
  on conflict do nothing;

  select s.code into v_code
  from public.share_links s
  where s.cubemeet_id = p_cubemeet_id or s.community_id = p_community_id;

  return v_code;
end;
$$;

-- 3. A new code. The old one stops working and whoever only looked needs the new one; people who are
-- in stay in. The code changes first: open_share_link holds its row, so nobody slips in between.
create function public.renew_share_link(
  p_cubemeet_id uuid default null,
  p_community_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := public.new_share_code();
begin
  perform public.check_can_share(p_cubemeet_id, p_community_id);

  update public.share_links s
  set code = v_code, created_at = now()
  where s.cubemeet_id = p_cubemeet_id or s.community_id = p_community_id;

  if not found then
    insert into public.share_links (code, cubemeet_id, community_id)
    values (v_code, p_cubemeet_id, p_community_id);
  end if;

  delete from public.link_access l
  where l.cubemeet_id = p_cubemeet_id or l.community_id = p_community_id;

  return v_code;
end;
$$;

-- 4. Opening one: says where it leads, and remembers it for whoever could not get in yet. A link made
-- while something was private keeps working when it is public.
create function public.open_share_link(p_code text)
returns table (cubemeet_id uuid, community_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_community uuid;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select s.cubemeet_id, s.community_id into v_cubemeet, v_community
  from public.share_links s
  where s.code = p_code
  for share;

  if not found then
    raise exception 'link_not_found';
  end if;

  if (v_cubemeet is not null and not public.can_open_cubemeet(v_cubemeet))
    or (v_community is not null and not public.can_open_community(v_community)) then
    insert into public.link_access (profile_id, cubemeet_id, community_id)
    values (v_user, v_cubemeet, v_community)
    on conflict do nothing;
  end if;

  return query select v_cubemeet, v_community;
end;
$$;

-- 5. For people without an account. Both run as their owner: the columns are the whole protection.
-- A Cubemeet shows what get_public_cubemeet shows, never people, numbers, organizers, times or the
-- meeting link. No row for an old or wrong code.
create function public.preview_share_link(p_code text)
returns table (
  cubemeet_id uuid,
  community_id uuid,
  name text,
  description text,
  avatar_path text,
  kind text,
  is_private boolean,
  status text,
  location_type text,
  venue text,
  address text,
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  time_zone text,
  event_codes text[],
  event_names text[],
  live_rounds jsonb,
  joining_open boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    null::uuid,
    c.name,
    c.description,
    null::text,
    c.kind,
    public.cubemeet_private(c.is_private, c.community_id),
    c.status,
    c.location_type,
    c.venue,
    c.address,
    c.start_date,
    c.start_time,
    c.end_date,
    c.end_time,
    c.time_zone,
    coalesce(ev.codes, '{}'::text[]),
    coalesce(ev.names, '{}'::text[]),
    coalesce(live.rounds, '[]'::jsonb),
    -- Counted here: cubemeet_going_count answers 0 to someone who can't open the Cubemeet.
    public.cubemeet_registration_state(
      c.status, c.registration_override, c.registration_deadline, c.registration_capacity,
      (select count(*)::integer from public.cubemeet_participants p where p.cubemeet_id = c.id)
    ) = 'open'
  from public.share_links s
  join public.cubemeets c on c.id = s.cubemeet_id
  left join lateral (
    select
      array_agg(e.code order by e.sort_order) as codes,
      array_agg(e.name order by e.sort_order) as names
    from public.cubemeet_events ce
    join public.event_catalog e on e.code = ce.event_code
    where ce.cubemeet_id = c.id
  ) ev on true
  left join lateral (
    select
      jsonb_agg(
        jsonb_build_object(
          'event', r.event_code,
          'round', r.round_number,
          'rounds', (
            select count(*) from public.cubemeet_rounds other
            where other.cubemeet_id = r.cubemeet_id and other.event_code = r.event_code
          )
        )
        order by e.sort_order, r.round_number
      ) as rounds
    from public.cubemeet_rounds r
    join public.event_catalog e on e.code = r.event_code
    where r.cubemeet_id = c.id and r.status = 'ongoing' and c.status = 'ongoing'
  ) live on true
  where s.code = p_code and c.status <> 'draft'
  union all
  select
    null, c.id, c.name, c.description, c.avatar_path, null, c.membership_type = 'private',
    null, null, null, null, null, null, null, null, null, null, null, null, null
  from public.share_links s
  join public.communities c on c.id = s.community_id
  where s.code = p_code
$$;

create function public.get_public_community(p_community_id uuid)
returns table (id uuid, name text, description text, avatar_path text, membership_type text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.description, c.avatar_path, c.membership_type
  from public.communities c
  where c.id = p_community_id and c.membership_type <> 'private'
$$;

revoke execute on function
  public.get_share_link(uuid, uuid), public.renew_share_link(uuid, uuid),
  public.open_share_link(text), public.preview_share_link(text), public.get_public_community(uuid)
from public, anon, authenticated;
grant execute on function
  public.get_share_link(uuid, uuid), public.renew_share_link(uuid, uuid),
  public.open_share_link(text)
to authenticated;
grant execute on function public.preview_share_link(text), public.get_public_community(uuid)
to anon;
