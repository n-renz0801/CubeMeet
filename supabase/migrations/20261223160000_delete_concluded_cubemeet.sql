-- The creator may now also delete a Concluded Cubemeet (PRD 5.12). Everything that hangs off it is
-- removed by the existing cascades; scrambles keep their rows (round_id is set to null), so a used
-- scramble is never handed out again. `create or replace` keeps the existing grants.

create or replace function public.delete_cubemeet(p_id uuid)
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

  -- Drafts have their own function, delete_cubemeet_draft.
  if not found or v_creator <> v_user or v_status = 'draft' then
    raise exception 'cubemeet_not_found';
  end if;

  delete from public.cubemeets where id = p_id;

  return p_id;
end;
$$;
