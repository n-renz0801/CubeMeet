begin;

select plan(36);

-- Two people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_s', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_s', 'Bob', 'test');

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.start_cubemeet(uuid)', 'execute'),
  false, 'anon cannot execute start_cubemeet');
select is(has_function_privilege('authenticated', 'public.start_cubemeet(uuid)', 'execute'),
  true, 'authenticated can execute start_cubemeet');
select is(has_function_privilege('anon', 'public.conclude_cubemeet(uuid)', 'execute'),
  false, 'anon cannot execute conclude_cubemeet');
select is(has_function_privilege('authenticated', 'public.conclude_cubemeet(uuid)', 'execute'),
  true, 'authenticated can execute conclude_cubemeet');
select is(has_function_privilege('anon', 'public.delete_cubemeet(uuid)', 'execute'),
  false, 'anon cannot execute delete_cubemeet');
select is(has_function_privilege('authenticated', 'public.delete_cubemeet(uuid)', 'execute'),
  true, 'authenticated can execute delete_cubemeet');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.start_cubemeet('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot start a cubemeet');

-- Alice publishes four Cubemeets and saves one draft
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Start Me', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet to start');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Ongoing One', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet to conclude');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Concluded One', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet that will be Concluded');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Still Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Delete Me', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet to delete');

select set_config('test.start_me',
  (select id::text from public.cubemeets where name = 'Start Me'), true);
select set_config('test.ongoing_one',
  (select id::text from public.cubemeets where name = 'Ongoing One'), true);
select set_config('test.concluded_one',
  (select id::text from public.cubemeets where name = 'Concluded One'), true);
select set_config('test.still_draft',
  (select id::text from public.cubemeets where name = 'Still Draft'), true);
select set_config('test.delete_me',
  (select id::text from public.cubemeets where name = 'Delete Me'), true);

-- Only the database owner can move a Cubemeet to Ongoing or Concluded directly
reset role;
update public.cubemeets set status = 'ongoing' where name = 'Ongoing One';
update public.cubemeets set status = 'concluded' where name = 'Concluded One';
set local role authenticated;

-- Start
select lives_ok(
  $$select public.start_cubemeet(current_setting('test.start_me')::uuid)$$,
  'alice starts her Upcoming Cubemeet');
select is((select status from public.cubemeets where id = current_setting('test.start_me')::uuid),
  'ongoing', 'the started Cubemeet is Ongoing');
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.start_me')::uuid)$$,
  'P0001', 'invalid_status', 'an Ongoing Cubemeet cannot be started again');
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.concluded_one')::uuid)$$,
  'P0001', 'invalid_status', 'a Concluded Cubemeet cannot be started');
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.still_draft')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'a draft cannot be started');
select throws_ok(
  $$select public.start_cubemeet('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist cannot be started');

-- Conclude
select lives_ok(
  $$select public.conclude_cubemeet(current_setting('test.ongoing_one')::uuid)$$,
  'alice concludes her Ongoing Cubemeet');
select is(
  (select status from public.cubemeets where id = current_setting('test.ongoing_one')::uuid),
  'concluded', 'the concluded Cubemeet is Concluded');
select throws_ok(
  $$select public.conclude_cubemeet(current_setting('test.ongoing_one')::uuid)$$,
  'P0001', 'invalid_status', 'a Concluded Cubemeet cannot be concluded again');
select throws_ok(
  $$select public.conclude_cubemeet(current_setting('test.delete_me')::uuid)$$,
  'P0001', 'invalid_status', 'an Upcoming Cubemeet cannot be concluded');
select throws_ok(
  $$select public.conclude_cubemeet(current_setting('test.still_draft')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'a draft cannot be concluded');

-- Bob cannot touch alice's Cubemeets
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.conclude_cubemeet(current_setting('test.start_me')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'bob cannot conclude alice Cubemeet');
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.delete_me')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'bob cannot start alice Cubemeet');
select throws_ok(
  $$select public.delete_cubemeet(current_setting('test.delete_me')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'bob cannot delete alice Cubemeet');
select throws_ok(
  $$select public.delete_cubemeet(current_setting('test.concluded_one')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'bob cannot delete alice Concluded Cubemeet');
select is((select count(*) from public.cubemeets where name = 'Delete Me'), 1::bigint,
  'alice Cubemeet is still there after bob tried to delete it');

-- Delete (alice)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.delete_me')::uuid)$$,
  'alice deletes her Upcoming Cubemeet');
select is((select count(*) from public.cubemeets where name = 'Delete Me'), 0::bigint,
  'the deleted Cubemeet is gone');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.start_me')::uuid)$$,
  'alice deletes her Ongoing Cubemeet');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.ongoing_one')::uuid)$$,
  'alice deletes her Concluded Cubemeet');
select is((select count(*) from public.cubemeets where name = 'Ongoing One'), 0::bigint,
  'the deleted Concluded Cubemeet is gone');
select throws_ok(
  $$select public.delete_cubemeet(current_setting('test.still_draft')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'a draft cannot be deleted here');
select throws_ok(
  $$select public.delete_cubemeet('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist cannot be deleted');

-- A signed-in token without a profile
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.concluded_one')::uuid)$$,
  'P0001', 'not_signed_in', 'a user without a profile cannot start');

select * from finish();
rollback;
