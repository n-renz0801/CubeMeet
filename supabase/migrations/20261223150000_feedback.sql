-- Feedback (PRD 16.2). Submitted through submit_feedback only; nobody can read, edit or delete
-- it from the app. The owner reads it in the Supabase dashboard.
-- Screenshots: a PRIVATE bucket `feedback`, JPEG only, in the sender's own folder
-- `<user id>/<random name>.jpg`, at most 3 per submission (owner, 23 Dec 2026).

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  reference_number bigint generated always as identity unique,
  profile_id uuid not null references public.profiles (id),
  category text not null,
  title text not null,
  description text not null,
  extra_info text,
  screenshot_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint feedback_category_valid check (category in ('bug', 'feature', 'improvement')),
  constraint feedback_title_valid check (title = btrim(title) and char_length(title) between 1 and 100),
  constraint feedback_description_valid check (char_length(description) between 1 and 2000),
  constraint feedback_extra_length check (extra_info is null or char_length(extra_info) <= 1000),
  constraint feedback_screenshots_max check (cardinality(screenshot_paths) <= 3)
);

create index feedback_profile_idx on public.feedback (profile_id, created_at);

-- No policies and no grants: the app cannot touch the table directly.
alter table public.feedback enable row level security;
revoke all on table public.feedback from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback', 'feedback', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Upload only, into the person's own folder.
create policy "feedback_insert_own_folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'feedback'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Returns the reference number, for example FB-000001. At most 10 submissions in 24 hours.
create function public.submit_feedback(
  p_category text,
  p_title text,
  p_description text,
  p_extra_info text default null,
  p_screenshot_paths text[] default '{}'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_title text := btrim(coalesce(p_title, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_extra text := nullif(btrim(coalesce(p_extra_info, '')), '');
  v_paths text[] := coalesce(p_screenshot_paths, '{}');
  v_number bigint;
begin
  -- The lock makes the daily limit hold when two submissions arrive together.
  perform 1 from public.profiles where id = v_user and deleted_at is null for update;
  if not found then
    raise exception 'not_signed_in';
  end if;

  if p_category is null or p_category not in ('bug', 'feature', 'improvement') then
    raise exception 'invalid_category';
  end if;
  if char_length(v_title) not between 1 and 100 then
    raise exception 'invalid_title';
  end if;
  if char_length(v_description) not between 1 and 2000 then
    raise exception 'invalid_description';
  end if;
  if char_length(v_extra) > 1000 then
    raise exception 'invalid_extra_info';
  end if;

  if cardinality(v_paths) > 3 or exists (
    select 1 from unnest(v_paths) as p(path)
    where p.path is null
      or p.path !~ ('^' || v_user::text || '/[a-z0-9-]{8,64}\.jpg$')
      or not exists (
        select 1 from storage.objects o where o.bucket_id = 'feedback' and o.name = p.path
      )
  ) then
    raise exception 'invalid_screenshots';
  end if;

  if (select count(*) from public.feedback
      where profile_id = v_user and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'rate_limited';
  end if;

  insert into public.feedback
    (profile_id, category, title, description, extra_info, screenshot_paths)
  values (v_user, p_category, v_title, v_description, v_extra, v_paths)
  returning reference_number into v_number;

  return 'FB-' || lpad(v_number::text, 6, '0');
end;
$$;

revoke execute on function public.submit_feedback(text, text, text, text, text[]) from public, anon;
grant execute on function public.submit_feedback(text, text, text, text, text[]) to authenticated;

-- Account deletion keeps the feedback text and drops the screenshot links. The Edge Function
-- removes the files.
create or replace function public.delete_account_data(p_user_id uuid)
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

  update public.feedback set screenshot_paths = '{}' where profile_id = p_user_id;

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

