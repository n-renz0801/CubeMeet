begin;

select plan(29);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_er', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_er', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_er', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_er', 'Dave', 'test');

-- Alice publishes a Cubemeet with three events
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Er Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select set_config('test.id',
  (select id::text from public.cubemeets where name = 'Er Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.id')::uuid, array['333', '222', '444'])$$,
  'alice adds three events');

select is(
  has_function_privilege('anon', 'public.register_for_cubemeet(uuid, text[])', 'execute'),
  false, 'anon cannot execute register_for_cubemeet');
select is(
  has_function_privilege('anon', 'public.set_my_events(uuid, text[])', 'execute'),
  false, 'anon cannot execute set_my_events');

-- Registering
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.id')::uuid, array['333', '555'])$$,
  'P0001', 'invalid_events', 'an event that is not on the Cubemeet is refused');
select is(
  (select count(*)::int from public.cubemeet_participants
    where cubemeet_id = current_setting('test.id')::uuid),
  0, 'a refused registration saves nothing');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.id')::uuid, array['333', '444', '333'])$$,
  'bob registers for two events');
select is(
  (select array_agg(event_code order by event_code) from public.cubemeet_event_registrations
    where profile_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  array['333', '444']::text[], 'bob has both events once');

select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.id')::uuid)$$,
  'carol registers without events');
select is(
  (select count(*)::int from public.cubemeet_event_registrations
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  0, 'carol has no events');

select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333'])$$,
  'P0001', 'not_registered', 'dave must register first');

-- Changing events
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
    values (current_setting('test.id')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '222')$$,
  '42501', null, 'the table cannot be written directly');
select lives_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333', '222'])$$,
  'bob swaps 4x4 for 2x2');
select is(
  (select array_agg(event_code order by event_code) from public.cubemeet_event_registrations
    where profile_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  array['222', '333']::text[], 'bob has the new list');
reset role;
select is(
  (select count(*)::int from public.notifications
    where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and type = 'event_withdrew' and event_code = '444'),
  1, 'alice hears that bob dropped 4x4');

set local role authenticated;
select throws_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['555'])$$,
  'P0001', 'invalid_events', 'changing to an unknown event is refused');
select throws_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, null)$$,
  'P0001', 'invalid_events', 'a missing list is refused');

-- Full does not lock
reset role;
update public.cubemeets set registration_capacity = 2
  where id = current_setting('test.id')::uuid;
set local role authenticated;
select lives_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333'])$$,
  'a full Cubemeet still lets bob change events');

-- A passed deadline locks, even when full
reset role;
update public.cubemeets set registration_deadline = now() - interval '1 hour'
  where id = current_setting('test.id')::uuid;
set local role authenticated;
select throws_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333', '222'])$$,
  'P0001', 'registration_closed', 'a passed deadline locks a full Cubemeet');

-- Reopened by hand, then closed by hand
reset role;
update public.cubemeets set registration_override = 'open'
  where id = current_setting('test.id')::uuid;
set local role authenticated;
select lives_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333', '222'])$$,
  'reopening by hand unlocks');
reset role;
update public.cubemeets set registration_override = 'closed'
  where id = current_setting('test.id')::uuid;
set local role authenticated;
select throws_ok(
  $$select public.set_my_events(current_setting('test.id')::uuid, array['333'])$$,
  'P0001', 'registration_closed', 'closing by hand locks');

-- Removing an event
reset role;
update public.cubemeets
  set registration_override = null, registration_deadline = null, registration_capacity = null
  where id = current_setting('test.id')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.id')::uuid, array['333'])$$,
  'alice registers for 3x3');
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.id')::uuid, '333')$$,
  'alice removes 3x3');
reset role;
select is(
  (select count(*)::int from public.notifications
    where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
      and type = 'event_removed' and event_code = '333'),
  1, 'bob, registered for 3x3, is told');
select is(
  (select count(*)::int from public.notifications
    where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and type = 'event_removed'),
  0, 'the person removing it is not told');
select is(
  (select count(*)::int from public.notifications
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and type = 'event_removed'),
  0, 'carol, not registered for it, is not told');
select is(
  (select count(*)::int from public.cubemeet_event_registrations where event_code = '333'
    and cubemeet_id = current_setting('test.id')::uuid),
  0, 'the registrations for 3x3 are gone');

-- Withdrawing clears the person's events
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.id')::uuid)$$,
  'bob withdraws');
select is(
  (select count(*)::int from public.cubemeet_event_registrations
    where profile_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0, 'bob has no events left');

select * from finish();
rollback;
