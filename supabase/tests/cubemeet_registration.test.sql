begin;

select plan(52);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_r', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_r', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_r', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_r', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.register_for_cubemeet(uuid, text[])', 'execute'),
  false, 'anon cannot execute register_for_cubemeet');
select is(has_function_privilege('authenticated', 'public.register_for_cubemeet(uuid, text[])', 'execute'),
  true, 'authenticated can execute register_for_cubemeet');
select is(has_function_privilege('anon', 'public.withdraw_from_cubemeet(uuid)', 'execute'),
  false, 'anon cannot execute withdraw_from_cubemeet');
select is(has_function_privilege('authenticated', 'public.withdraw_from_cubemeet(uuid)', 'execute'),
  true, 'authenticated can execute withdraw_from_cubemeet');
select is(has_function_privilege('anon', 'public.get_registration(uuid)', 'execute'),
  false, 'anon cannot execute get_registration');
select is(has_function_privilege('authenticated', 'public.get_registration(uuid)', 'execute'),
  true, 'authenticated can execute get_registration');
select is(
  has_function_privilege('authenticated',
    'public.cubemeet_registration_state(text, text, timestamptz, integer, bigint)', 'execute'),
  false, 'authenticated cannot execute the state helper');
select is(has_table_privilege('anon', 'public.cubemeet_participants', 'select'),
  false, 'anon cannot read the participants table');
select is(has_table_privilege('authenticated', 'public.cubemeet_participants', 'insert'),
  false, 'authenticated cannot insert into the participants table');
select is(has_table_privilege('authenticated', 'public.cubemeet_participants', 'update'),
  false, 'authenticated cannot update the participants table');
select is(has_table_privilege('authenticated', 'public.cubemeet_participants', 'delete'),
  false, 'authenticated cannot delete from the participants table');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.register_for_cubemeet('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot register');

-- Alice publishes one Cubemeet and saves one draft
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Reg Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Reg Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Reg Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Reg Test Draft'), true);

-- A new Cubemeet: nobody registered, open
select is(
  (select participant_count from public.get_registration(current_setting('test.meet')::uuid)),
  0, 'a new Cubemeet has no participants');
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'open', 'a new Cubemeet is open for registration');
select throws_ok(
  $$select * from public.get_registration(current_setting('test.draft')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'a draft has no registration');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.draft')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'nobody can register for a draft');
select throws_ok(
  $$select public.register_for_cubemeet('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist cannot be registered for');

-- Alice registers
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice registers');
select is(
  (select count(*) from public.cubemeet_participants
    where cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'one participant row exists');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'already_registered', 'alice cannot register twice');
select is(
  (select is_registered from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'alice sees that she is registered');
select is(
  (select count(*) from public.notifications
    where type = 'registration_confirmed' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'alice got a confirmation notification');
select is(
  (select actor_id from public.notifications
    where type = 'registration_confirmed' and cubemeet_id = current_setting('test.meet')::uuid),
  null::uuid, 'the confirmation has no actor');

-- Bob registers and withdraws
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob registers');
select is(
  (select participant_count from public.get_registration(current_setting('test.meet')::uuid)),
  2, 'bob sees two participants');
select is(
  (select is_registered from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'bob sees that he is registered');
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob withdraws');
select throws_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'not_registered', 'bob cannot withdraw twice');
select is(
  (select is_registered from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'bob is no longer registered');
select is(
  (select count(*) from public.cubemeet_participants
    where cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'one participant row is left');

-- Alice (the creator) was told about bob's withdrawal
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'participant_withdrew' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'the creator got a withdrawal notification');
select is(
  (select actor_id from public.notifications
    where type = 'participant_withdrew' and cubemeet_id = current_setting('test.meet')::uuid),
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'the withdrawal notification names bob');

-- Capacity of 1: alice holds the only slot
reset role;
update public.cubemeets set registration_capacity = 1
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'full', 'a Cubemeet at capacity is full');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'registration_full', 'carol cannot register when full');

-- A withdrawal frees the slot
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice withdraws');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol registers into the freed slot');

-- Closed by hand (capacity cleared)
reset role;
update public.cubemeets set registration_capacity = null, registration_override = 'closed'
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'closed', 'registration closed by hand shows closed');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'registration_closed', 'bob cannot register when closed by hand');

-- Reopened by hand after the deadline passed: the deadline no longer applies
reset role;
update public.cubemeets
  set registration_override = 'open', registration_deadline = now() - interval '1 day'
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'open', 'a reopened Cubemeet ignores a passed deadline');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob registers after a manual reopen');

-- Deadline passed and no manual override
reset role;
update public.cubemeets set registration_override = null
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'deadline_passed', 'a passed deadline closes registration');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'registration_closed', 'alice cannot register after the deadline');

-- A deadline in the future leaves it open
reset role;
update public.cubemeets set registration_deadline = now() + interval '1 day'
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'open', 'a future deadline leaves registration open');

-- A deleted profile is treated as signed out
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'not_signed_in', 'a deleted profile cannot register');

-- Concluded: no registration changes
reset role;
update public.cubemeets set status = 'concluded', registration_deadline = null
  where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'concluded', 'a concluded Cubemeet shows concluded');
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'invalid_status', 'nobody can register for a concluded Cubemeet');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'invalid_status', 'nobody can withdraw from a concluded Cubemeet');

-- Column rules and cascade (as the test owner)
reset role;
select throws_ok(
  $$update public.cubemeets set registration_capacity = 0
    where id = current_setting('test.meet')::uuid$$,
  '23514', null, 'a capacity of 0 is refused');
select throws_ok(
  $$update public.cubemeets set registration_override = 'maybe'
    where id = current_setting('test.meet')::uuid$$,
  '23514', null, 'an unknown override value is refused');
delete from public.cubemeets where id = current_setting('test.meet')::uuid;
select is(
  (select count(*) from public.cubemeet_participants
    where cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its participants');

select * from finish();
rollback;
