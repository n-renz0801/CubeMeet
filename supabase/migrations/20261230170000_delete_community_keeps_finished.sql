-- D14 (approved 30 Dec 2026): deleting a community keeps its finished Cubemeets with their results.
-- They become independent. Its other Cubemeets (drafts, upcoming, live) are deleted, as before.
--
-- The link used to delete every Cubemeet of the community. Now it is emptied instead, and
-- delete_community deletes the unfinished ones itself first. No existing row changes.

alter table public.cubemeets
  drop constraint cubemeets_community_id_fkey,
  add constraint cubemeets_community_id_fkey
    foreign key (community_id) references public.communities (id) on delete set null;

-- `create or replace` keeps the existing grants.
create or replace function public.delete_community(p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  -- The lock also keeps new Cubemeets from joining the community while it is deleted.
  select owner_id into v_owner
  from public.communities
  where id = p_community_id
  for update;

  if not found then
    raise exception 'community_not_found';
  end if;
  if v_owner <> v_user then
    raise exception 'not_owner';
  end if;

  delete from public.cubemeets
  where community_id = p_community_id and status <> 'concluded';

  delete from public.communities where id = p_community_id;
end;
$$;
