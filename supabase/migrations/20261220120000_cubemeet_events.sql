-- Phase 7 slice 7a: the events of a Cubemeet (PRD 5.11 and 7). Rules: docs/DECISIONS_AND_OPEN_ITEMS.md,
-- section 9. Owner decisions (20 Dec 2026): events are added and removed on a new Events screen
-- opened from the Cubemeet page; each event can be on a Cubemeet once; events are shown in the fixed
-- catalog order; nobody is notified in 7a (asked again in 7c, when event registration exists). Only a
-- published Cubemeet that is Upcoming or Ongoing can change its events; a draft has none.
-- Rounds come in 7b, event registration in 7c. Later phases must extend remove_cubemeet_event to
-- delete the event's registrations, rounds and solves (PRD 5.11), and Activity History (Phase 10)
-- records adding and removing. Deleting a Cubemeet deletes its events (on delete cascade), so
-- delete_cubemeet needs no change for this table.

-- 1. The catalog: the official WCA events plus FTO (official from 2 January 2027; the WCA Board
-- announced it on 25 June 2026). Clock stays until the 2027 World Championship; a later migration
-- sets is_active to false for it. An inactive event cannot be added to a Cubemeet, but a Cubemeet
-- that already has it keeps it and can still remove it. sort_order is the WCA order, with FTO after
-- Square-1 (my choice, unconfirmed). Custom Events are deferred (PRD 17).
create table public.event_catalog (
  code text primary key,
  name text not null,
  sort_order smallint not null,
  is_active boolean not null default true,
  constraint event_catalog_code_valid check (code ~ '^[a-z0-9]{2,10}$'),
  constraint event_catalog_name_unique unique (name),
  constraint event_catalog_sort_order_unique unique (sort_order)
);

-- Security pattern (docs/ARCHITECTURE.md): read-only for logged-in users; the catalog changes only
-- through migrations.
alter table public.event_catalog enable row level security;

grant select on table public.event_catalog to authenticated;

create policy "event_catalog_select_authenticated"
  on public.event_catalog
  for select
  to authenticated
  using (true);

insert into public.event_catalog (code, name, sort_order) values
  ('333', '3x3', 1),
  ('222', '2x2', 2),
  ('444', '4x4', 3),
  ('555', '5x5', 4),
  ('666', '6x6', 5),
  ('777', '7x7', 6),
  ('333bf', '3x3 Blindfolded', 7),
  ('333fm', '3x3 Fewest Moves', 8),
  ('333oh', '3x3 One-Handed', 9),
  ('clock', 'Clock', 10),
  ('minx', 'Megaminx', 11),
  ('pyram', 'Pyraminx', 12),
  ('skewb', 'Skewb', 13),
  ('sq1', 'Square-1', 14),
  ('fto', 'FTO', 15),
  ('444bf', '4x4 Blindfolded', 16),
  ('555bf', '5x5 Blindfolded', 17),
  ('333mbf', '3x3 Multi-Blind', 18);

-- 2. The events of each Cubemeet. Deleting a Cubemeet deletes its rows.
create table public.cubemeet_events (
  cubemeet_id uuid not null references public.cubemeets (id) on delete cascade,
  event_code text not null references public.event_catalog (code),
  added_at timestamptz not null default now(),
  primary key (cubemeet_id, event_code)
);

-- Visible to everyone who can read the Cubemeet (a draft only to its creator); the subquery on
-- cubemeets runs under the caller's own row security. Writes only through the functions below.
alter table public.cubemeet_events enable row level security;

grant select on table public.cubemeet_events to authenticated;

create policy "cubemeet_events_select_authenticated"
  on public.cubemeet_events
  for select
  to authenticated
  using (exists (select 1 from public.cubemeets c where c.id = cubemeet_id));

-- 3. The events of a Cubemeet in catalog order, under the caller's own rights (a Cubemeet the
-- caller cannot read has no rows).
create function public.list_cubemeet_events(p_cubemeet_id uuid)
returns table (code text, name text, sort_order smallint, is_active boolean)
language sql
stable
set search_path = ''
as $$
  select e.code, e.name, e.sort_order, e.is_active
  from public.cubemeet_events ce
  join public.event_catalog e on e.code = ce.event_code
  where ce.cubemeet_id = p_cubemeet_id
  order by e.sort_order
$$;

revoke execute on function public.list_cubemeet_events(uuid) from public, anon;
grant execute on function public.list_cubemeet_events(uuid) to authenticated;

-- 4. Add events. The creator and organizers of an Upcoming or Ongoing Cubemeet. Errors:
-- not_signed_in; cubemeet_not_found (missing Cubemeet, a draft, or a caller who is not the creator
-- or an organizer); invalid_status (not Upcoming or Ongoing); invalid_events (no codes, or a code
-- that is not an active catalog event; nothing is added then). A code that is already on the
-- Cubemeet is ignored, so adding twice is harmless.
create function public.add_cubemeet_events(p_cubemeet_id uuid, p_codes text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status into v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = p_cubemeet_id and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  if p_codes is null
    or cardinality(p_codes) = 0
    or exists (
      select 1
      from unnest(p_codes) as c(code)
      where not exists (
        select 1 from public.event_catalog e where e.code = c.code and e.is_active
      )
    ) then
    raise exception 'invalid_events';
  end if;

  insert into public.cubemeet_events (cubemeet_id, event_code)
  select distinct p_cubemeet_id, c.code
  from unnest(p_codes) as c(code)
  on conflict do nothing;
end;
$$;

revoke execute on function public.add_cubemeet_events(uuid, text[]) from public, anon;
grant execute on function public.add_cubemeet_events(uuid, text[]) to authenticated;

-- 5. Remove an event. Same callers and errors as add_cubemeet_events, plus event_not_found (the
-- Cubemeet does not have that event). An inactive (retired) event can still be removed.
create function public.remove_cubemeet_event(p_cubemeet_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_status text;
begin
  if v_user is null
    or not exists (select 1 from public.profiles where id = v_user and deleted_at is null) then
    raise exception 'not_signed_in';
  end if;

  select status into v_status
  from public.cubemeets
  where id = p_cubemeet_id
  for update;

  if not found
    or v_status = 'draft'
    or not exists (
      select 1 from public.cubemeet_organizers
      where cubemeet_id = p_cubemeet_id and profile_id = v_user
    ) then
    raise exception 'cubemeet_not_found';
  end if;

  if v_status not in ('upcoming', 'ongoing') then
    raise exception 'invalid_status';
  end if;

  delete from public.cubemeet_events
  where cubemeet_id = p_cubemeet_id and event_code = p_code;

  if not found then
    raise exception 'event_not_found';
  end if;
end;
$$;

revoke execute on function public.remove_cubemeet_event(uuid, text) from public, anon;
grant execute on function public.remove_cubemeet_event(uuid, text) to authenticated;
