begin;
select plan(20);

-- Two people sign up (the trigger creates their profiles)
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.test',
   '{"username":"alice_cube","display_name":"Alice","terms_version":"test-version"}'),
  ('22222222-2222-2222-2222-222222222222', 'bea@example.test',
   '{"username":"bea_cube","display_name":"Bea","terms_version":"test-version"}');

-- Bea already has a file in her own folder (added with full rights, as the Storage service would)
insert into storage.objects (bucket_id, name) values
  ('avatars', '22222222-2222-2222-2222-222222222222/bea-photo-0001.jpg');

-- The bucket
select is((select public from storage.buckets where id = 'avatars'),
  true, 'the avatars bucket is public');
select is((select file_size_limit from storage.buckets where id = 'avatars'),
  1048576::bigint, 'the avatars bucket limits files to 1 MB');
select is((select allowed_mime_types from storage.buckets where id = 'avatars'),
  array['image/jpeg'], 'the avatars bucket accepts only image/jpeg');

-- Column privilege
select ok(has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'update'),
  'authenticated can update avatar_path');
select ok(not has_column_privilege('anon', 'public.profiles', 'avatar_path', 'update'),
  'anon cannot update avatar_path');

-- Logged-in person: Alice, profile column
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;

update public.profiles set avatar_path = '11111111-1111-1111-1111-111111111111/alice-photo-0001.jpg'
  where id = '11111111-1111-1111-1111-111111111111';
select is((select avatar_path from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  '11111111-1111-1111-1111-111111111111/alice-photo-0001.jpg', 'a user can set an avatar path in their own folder');

select throws_ok($$update public.profiles set avatar_path = '22222222-2222-2222-2222-222222222222/alice-photo-0002.jpg' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'an avatar path in someone else''s folder is rejected');
select throws_ok($$update public.profiles set avatar_path = 'alice-photo-0002.jpg' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'an avatar path without the user folder is rejected');
select throws_ok($$update public.profiles set avatar_path = '11111111-1111-1111-1111-111111111111/alice-photo-0002.png' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'an avatar path that is not a .jpg file is rejected');

update public.profiles set avatar_path = null where id = '11111111-1111-1111-1111-111111111111';
select is((select avatar_path from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  null, 'a user can clear their avatar path');

update public.profiles set avatar_path = '11111111-1111-1111-1111-111111111111/alice-photo-0003.jpg'
  where id = '22222222-2222-2222-2222-222222222222';
select is((select avatar_path from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  null, 'a user cannot change someone else''s avatar path');

-- Logged-in person: Alice, storage files
select lives_ok($$insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/alice-photo-0001.jpg')$$,
  'a user can add a file in their own folder');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('avatars', '22222222-2222-2222-2222-222222222222/alice-photo-0002.jpg')$$,
  '42501', null, 'a user cannot add a file in someone else''s folder');

select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '11111111-1111-1111-1111-111111111111/%'),
  1, 'a user can see the files in their own folder');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '22222222-2222-2222-2222-222222222222/%'),
  0, 'a user cannot list the files in someone else''s folder');

-- Storage blocks direct SQL deletes unless this switch is on (the Storage API turns it on itself);
-- it lasts only for this test transaction.
set local storage.allow_delete_query = 'true';
select lives_ok($$delete from storage.objects where bucket_id = 'avatars' and name = '22222222-2222-2222-2222-222222222222/bea-photo-0001.jpg'$$,
  'deleting a file in someone else''s folder is accepted but removes nothing');
reset role;
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name = '22222222-2222-2222-2222-222222222222/bea-photo-0001.jpg'),
  1, 'a user cannot delete a file in someone else''s folder');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;
set local storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'avatars' and name = '11111111-1111-1111-1111-111111111111/alice-photo-0001.jpg';
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name = '11111111-1111-1111-1111-111111111111/alice-photo-0001.jpg'),
  0, 'a user can delete a file in their own folder');
reset role;

-- Logged-out visitors (anon)
set local role anon;
select throws_ok($$insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/anon-photo-0001.jpg')$$,
  '42501', null, 'anon cannot add a file to the avatars bucket');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'),
  0, 'anon cannot list the avatars bucket');
reset role;

select * from finish();
rollback;
