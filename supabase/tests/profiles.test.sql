begin;
select plan(24);

-- Two people sign up (the trigger creates their profiles)
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.test',
   '{"username":"Alice_Cube","display_name":"Alice","terms_version":"test-version"}'),
  ('22222222-2222-2222-2222-222222222222', 'bea@example.test',
   '{"username":"bea_cube","display_name":"  Bea  ","terms_version":"test-version"}');

select is((select username from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'alice_cube', 'sign-up stores the username in lowercase');
select is((select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Bea', 'sign-up trims the display name');
select is((select terms_accepted_version from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'test-version', 'sign-up stores the accepted terms version');

select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'c1@example.test', '{"username":"carol","display_name":"Carol"}')$$,
  'P0001', 'terms_version is required', 'sign-up without a terms version is rejected');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'c2@example.test', '{"display_name":"Carol","terms_version":"test-version"}')$$,
  '23514', null, 'sign-up without a username is rejected');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'c3@example.test', '{"username":"ab","display_name":"Carol","terms_version":"test-version"}')$$,
  '23514', null, 'a too-short username is rejected');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'c4@example.test', '{"username":"ALICE_cube","display_name":"Carol","terms_version":"test-version"}')$$,
  '23505', null, 'a username that differs only by case is rejected');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'c5@example.test', '{"username":"carol","terms_version":"test-version"}')$$,
  '23502', null, 'sign-up without a display name is rejected');

-- Logged-out visitors (anon)
set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$insert into public.profiles (id, username, display_name, terms_accepted_version) values ('44444444-4444-4444-4444-444444444444', 'dave', 'Dave', 'x')$$,
  '42501', null, 'anon cannot insert profiles');
reset role;

-- Logged-in person: Alice
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;

select is((select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')), 2, 'a logged-in user can read profiles');

update public.profiles set display_name = 'Alice C', bio = 'Hello'
  where id = '11111111-1111-1111-1111-111111111111';
select is((select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice C', 'a user can update their own display name');
select is((select bio from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Hello', 'a user can update their own bio');

update public.profiles set display_name = 'Hacked'
  where id = '22222222-2222-2222-2222-222222222222';
select is((select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Bea', 'a user cannot update someone else''s profile');

select throws_ok($$update public.profiles set username = 'new_name' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'the username cannot be changed');
select throws_ok($$update public.profiles set deleted_at = now() where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a user cannot set the deleted marker');
select throws_ok($$insert into public.profiles (id, username, display_name, terms_accepted_version) values ('44444444-4444-4444-4444-444444444444', 'dave', 'Dave', 'x')$$,
  '42501', null, 'a logged-in user cannot insert profiles');
select throws_ok($$delete from public.profiles where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a logged-in user cannot delete profiles');
select throws_ok($$update public.profiles set display_name = repeat('x', 41) where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'a display name longer than 40 characters is rejected');
select throws_ok($$update public.profiles set display_name = '   ' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'a blank display name is rejected');
select throws_ok($$update public.profiles set bio = repeat('x', 301) where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'a bio longer than 300 characters is rejected');
reset role;

-- Deleted accounts are hidden from everyone
update public.profiles set deleted_at = now(), username = null, display_name = 'Deleted User'
  where id = '22222222-2222-2222-2222-222222222222';
set local role authenticated;
select is((select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  0, 'a deleted profile is hidden from logged-in users');
reset role;

-- The sign-up function is not callable by the app roles
select ok(not has_function_privilege('anon', 'public.handle_new_user()', 'execute'),
  'anon cannot execute handle_new_user');
select ok(not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
  'authenticated cannot execute handle_new_user');

select * from finish();
rollback;