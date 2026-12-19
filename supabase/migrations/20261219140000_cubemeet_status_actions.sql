-- Phase 5 slice 2: Start, Conclude and Delete a published Cubemeet (screen 13). Rules:
-- docs/DECISIONS_AND_OPEN_ITEMS.md, section 9. Only the creator may call these (organizers come
-- later). A missing Cubemeet, a draft and one of someone else all raise cubemeet_not_found. The
-- creator's own Cubemeet in the wrong status raises invalid_status.
--   start_cubemeet:    Upcoming -> Ongoing (no other rule).
--   conclude_cubemeet: Ongoing -> Concluded (permanent, read-only, no reopening).
--   delete_cubemeet:   Upcoming or Ongoing only. It removes the cubemeets row; events, rounds,
--                      registrations, solves, the link and QR code and notifications are added to
--                      it by the later slices that create them.
-- Each function returns the Cubemeet id.

create function public.start_cubemeet(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status <> 'upcoming' then
    raise exception 'invalid_status';
  end if;

  update public.cubemeets
  set status = 'ongoing',
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$$;

create function public.conclude_cubemeet(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status <> 'ongoing' then
    raise exception 'invalid_status';
  end if;

  update public.cubemeets
  set status = 'concluded',
      updated_at = now()
  where id = p_id;

  return p_id;
end;
$$;

create function public.delete_cubemeet(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_creator uuid;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select creator_id, status into v_creator, v_status
  from public.cubemeets
  where id = p_id
  for update;

  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  delete from public.cubemeets where id = p_id;

  return p_id;
end;
$$;

revoke execute on function public.start_cubemeet(uuid) from public, anon;
grant execute on function public.start_cubemeet(uuid) to authenticated;
revoke execute on function public.conclude_cubemeet(uuid) from public, anon;
grant execute on function public.conclude_cubemeet(uuid) to authenticated;
revoke execute on function public.delete_cubemeet(uuid) from public, anon;
grant execute on function public.delete_cubemeet(uuid) to authenticated;
