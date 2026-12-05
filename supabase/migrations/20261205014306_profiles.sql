-- Phase 2: profiles table, sign-up trigger and security rules.
-- profiles.id equals the Auth user id, but there is deliberately NO foreign key
-- to auth.users: when an account is deleted the profile row must survive
-- (anonymized) so historical results never disappear (open item 6).

create table public.profiles (
  id uuid primary key,
  username text,
  display_name text not null,
  bio text,
  avatar_path text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  terms_accepted_version text not null,
  terms_accepted_at timestamptz not null default now(),
  constraint profiles_username_key unique (username),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_username_required check (username is not null or deleted_at is not null),
  constraint profiles_display_name_valid check (display_name = btrim(display_name) and char_length(display_name) between 1 and 40),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 300),
  constraint profiles_terms_version_length check (char_length(terms_accepted_version) between 1 and 40)
);

-- Creates the profile when a person signs up. The app passes username,
-- display_name and terms_version as sign-up metadata. If anything is missing
-- or invalid, the whole sign-up fails.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(btrim(new.raw_user_meta_data ->> 'terms_version'), '') = '' then
    raise exception 'terms_version is required';
  end if;

  insert into public.profiles (id, username, display_name, terms_accepted_version)
  values (
    new.id,
    lower(btrim(new.raw_user_meta_data ->> 'username')),
    btrim(new.raw_user_meta_data ->> 'display_name'),
    btrim(new.raw_user_meta_data ->> 'terms_version')
  );

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security pattern (docs/ARCHITECTURE.md)
alter table public.profiles enable row level security;

grant select on table public.profiles to authenticated;
grant update (display_name, bio) on table public.profiles to authenticated;

create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (deleted_at is null);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()) and deleted_at is null)
  with check (id = (select auth.uid()) and deleted_at is null);