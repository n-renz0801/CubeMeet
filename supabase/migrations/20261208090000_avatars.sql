-- Profile pictures (Phase 2).
-- 1. A PUBLIC bucket `avatars`: a picture loads from a plain URL. The app uploads a JPEG that it
--    resized on the device, into the person's own folder `<user id>/<random name>.jpg`.
--    The bucket itself refuses anything above 1 MB or that is not declared as image/jpeg.
-- 2. Storage policies: a signed-in person can only add, see and remove files inside their own
--    folder. There is no update policy because every upload uses a new random name.
-- 3. profiles.avatar_path becomes updatable by its owner, and a check constraint makes sure it
--    can only point at a file in the owner's own folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars_insert_own_folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_select_own_folder"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_delete_own_folder"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

alter table public.profiles
  add constraint profiles_avatar_path_valid
  check (
    avatar_path is null
    or avatar_path ~ ('^' || id::text || '/[a-z0-9-]{8,64}\.jpg$')
  );

grant update (avatar_path) on table public.profiles to authenticated;
