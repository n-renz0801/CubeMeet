begin;

select plan(29);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_p', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_p', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_p', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_p', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon', 'public.list_cubemeet_participants(uuid, text, integer, integer)', 'execute'),
  false, 'anon cannot execute list_cubemeet_participants');
select is(
  has_function_privilege('authenticated', 'public.list_cubemeet_participants(uuid, text, integer, integer)', 'execute'),
  true, 'authenticated can execute list_cubemeet_participants');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select * from public.list_cubemeet_participants('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot list participants');

-- Alice publishes a Cubemeet and saves a draft, registers, and appoints Bob as an organizer
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Part Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Part Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Part Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Part Test Draft'), true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice registers');
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob as an organizer');

-- Bob and Carol register
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob registers');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol registers');

-- Dave (a deleted account) has a row too; only the owner can add it
reset role;
insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (current_setting('test.meet')::uuid, 'dddddddd-dddd-dddd-dddd-dddddddddddd');
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);

-- The list: three people, the deleted account is hidden, alphabetical
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid)),
  3::bigint, 'three participants are listed and the deleted account is hidden');
select is(
  array(select display_name from public.list_cubemeet_participants(current_setting('test.meet')::uuid)),
  array['Alice', 'Bob', 'Carol'], 'participants are in alphabetical order');
select is(
  (select role from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where username = 'alice_p'),
  'creator', 'the creator has the creator role');
select is(
  (select role from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where username = 'bob_p'),
  'organizer', 'an appointed organizer has the organizer role');
select is(
  (select role from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where username = 'carol_p'),
  'participant', 'anyone else has the participant role');
select is(
  (select total_count from public.list_cubemeet_participants(current_setting('test.meet')::uuid) limit 1),
  3::bigint, 'the total counts the visible participants');

-- Search
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, 'bo')),
  1::bigint, 'search finds a display name');
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, 'carol_p')),
  1::bigint, 'search finds a username');
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, '  ALICE ')),
  1::bigint, 'search ignores case and surrounding spaces');
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, '%')),
  0::bigint, 'a wildcard in the search is matched as text');
select is(
  (select total_count from public.list_cubemeet_participants(current_setting('test.meet')::uuid, 'bob') limit 1),
  3::bigint, 'the total is not narrowed by the search');

-- Paging
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, null, 2, 0)),
  2::bigint, 'the first page of two has two rows');
select is(
  (select display_name from public.list_cubemeet_participants(current_setting('test.meet')::uuid, null, 2, 2)),
  'Carol', 'the second page of two has the last person');
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid, null, 0, 0)),
  1::bigint, 'a limit of 0 is raised to 1');
select is(
  (select display_name from public.list_cubemeet_participants(current_setting('test.meet')::uuid, null, 1, -5)),
  'Alice', 'a negative offset starts at the first person');

-- Not visible or not there
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.draft')::uuid)),
  0::bigint, 'a draft has no participants to list');
select is(
  (select count(*) from public.list_cubemeet_participants('00000000-0000-0000-0000-000000000000')),
  0::bigint, 'a Cubemeet that does not exist lists nobody');

-- A withdrawal leaves the list
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol withdraws');
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid)),
  2::bigint, 'a person who withdrew is no longer listed');

-- A Concluded Cubemeet still lists its participants
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select count(*) from public.list_cubemeet_participants(current_setting('test.meet')::uuid)),
  2::bigint, 'a Concluded Cubemeet still lists its participants');

select * from finish();
rollback;
