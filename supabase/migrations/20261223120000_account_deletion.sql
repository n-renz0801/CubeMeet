-- Account deletion, database part (decisions section 5). Only the delete-account Edge Function
-- calls this, with the service role, after it has checked the password.
-- Concluded Cubemeets are left untouched, so results and records stay as "Deleted User".
-- In every other Cubemeet the person's registration, event registrations, round entries, solves,
-- advancement overrides and organizer role are removed (owner, 23 Dec 2026).

-- Returns the old avatar path so the caller can remove the file. Safe to call again for an
-- account that is already anonymized (returns null), so a half-finished deletion can be retried.
create function public.delete_account_data(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avatar text;
  v_deleted timestamptz;
begin
  select avatar_path, deleted_at into v_avatar, v_deleted
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'account_not_found';
  end if;
  if v_deleted is not null then
    return null;
  end if;

  if exists (
    select 1 from public.cubemeets
    where creator_id = p_user_id and status in ('upcoming', 'ongoing')
  ) then
    raise exception 'owns_cubemeet';
  end if;

  -- Raises owns_community, which undoes everything.
  perform public.release_user_communities(p_user_id);
  perform public.release_user_social(p_user_id);

  delete from public.cubemeets where creator_id = p_user_id and status = 'draft';

  delete from public.cubemeet_round_overrides o
  using public.cubemeet_rounds r, public.cubemeets c
  where o.profile_id = p_user_id
    and r.id = o.round_id
    and c.id = r.cubemeet_id
    and c.status <> 'concluded';

  -- Cascades to event registrations, round entries and solves.
  delete from public.cubemeet_participants p
  using public.cubemeets c
  where p.profile_id = p_user_id and c.id = p.cubemeet_id and c.status <> 'concluded';

  delete from public.cubemeet_organizers o
  using public.cubemeets c
  where o.profile_id = p_user_id and c.id = o.cubemeet_id and c.status <> 'concluded';

  update public.cubemeet_ownership_offers
  set status = 'withdrawn', responded_at = now()
  where to_user_id = p_user_id and status = 'pending';

  update public.profiles
  set username = null,
      display_name = 'Deleted User',
      bio = null,
      avatar_path = null,
      deleted_at = now()
  where id = p_user_id;

  return v_avatar;
end;
$$;

revoke execute on function public.delete_account_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_account_data(uuid) to service_role;
