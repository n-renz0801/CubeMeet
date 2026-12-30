-- Who is in a later round comes out of the round before it, so nobody is added to one that has not
-- started. Round 1 stays open for adding, and so does every round that has started.

create or replace function public.add_round_entry(p_round_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cubemeet uuid;
  v_event text;
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select cubemeet_id, event_code into v_cubemeet, v_event
  from public.cubemeet_rounds
  where id = p_round_id;

  if not found then
    raise exception 'round_not_found';
  end if;

  select status into v_status
  from public.cubemeets
  where id = v_cubemeet
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = v_cubemeet and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if not exists (
    select 1 from public.cubemeet_event_registrations
    where cubemeet_id = v_cubemeet and profile_id = p_profile_id and event_code = v_event
  ) then
    raise exception 'not_registered_for_event';
  end if;

  -- Read under the lock: the round may have just started, or its start been undone.
  if exists (
    select 1 from public.cubemeet_rounds
    where id = p_round_id and round_number > 1 and status = 'upcoming'
  ) then
    raise exception 'round_not_started';
  end if;

  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code, source)
  values (p_round_id, p_profile_id, v_cubemeet, v_event, 'manual')
  on conflict do nothing;

  perform public.cubemeet_record_override(p_round_id, p_profile_id, 'include');
end;
$$;

-- Whoever was added too early comes out again, with the note that they go on whatever their result.
-- Not from a round whose start was undone or whose list was already decided: those people belong
-- there. Finished Cubemeets are left as they are.
with early as (
  delete from public.cubemeet_round_entries e
  using public.cubemeet_rounds r, public.cubemeet_rounds before, public.cubemeets c
  where r.id = e.round_id
    and r.round_number > 1
    and r.status = 'upcoming'
    and r.start_undone_at is null
    and before.cubemeet_id = r.cubemeet_id
    and before.event_code = r.event_code
    and before.round_number = r.round_number - 1
    and before.advancement_confirmed_at is null
    and c.id = r.cubemeet_id
    and c.status in ('upcoming', 'ongoing')
    and e.source = 'manual'
  returning before.id as before_id, e.profile_id
)
delete from public.cubemeet_round_overrides o
using early
where o.round_id = early.before_id
  and o.profile_id = early.profile_id
  and o.kind = 'include';
