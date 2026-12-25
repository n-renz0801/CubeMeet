begin;

select plan(29);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rs', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_rs', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_rs', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_rs', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_rs', 'Frank', 'test');

-- Permissions
select is(
  has_function_privilege('anon', 'public.reset_person_solves(uuid, uuid)', 'execute'),
  false, 'anon cannot execute reset_person_solves');
select is(
  has_function_privilege('authenticated', 'public.reset_person_solves(uuid, uuid)', 'execute'),
  true, 'authenticated can execute reset_person_solves');
select is(
  has_function_privilege('anon', 'public.reset_round_solves(uuid)', 'execute'),
  false, 'anon cannot execute reset_round_solves');
select is(
  has_function_privilege('authenticated', 'public.reset_round_solves(uuid)', 'execute'),
  true, 'authenticated can execute reset_round_solves');

-- Alice publishes a Cubemeet with 3x3 and 2x2 and appoints Bob; Carol and Erin register
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.save_cubemeet(null, true, 0::smallint, 'Rs Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null);
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Rs Meet'), true);
select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222']);
select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333', '222']::text[]);
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);

-- One round per event, with solves saved by Bob
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '222', 'bo3')::text, true);
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing');
select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing');
select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 2, 'dns');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1100, 'plus2');
select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 500, 'none');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.reset_person_solves('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot reset a person');
select throws_ok(
  $$select public.reset_round_solves('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot reset a round');
set local role authenticated;

-- A participant who is not an organizer
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot reset their own solves');
select throws_ok(
  $$select public.reset_round_solves(current_setting('test.r1')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot reset a round');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  3::bigint, 'a refused reset deletes nothing');

-- An unknown round
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.reset_person_solves('00000000-0000-0000-0000-000000000000', 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'round_not_found', 'a person cannot be reset in an unknown round');
select throws_ok(
  $$select public.reset_round_solves('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'round_not_found', 'an unknown round cannot be reset');

-- A draft Cubemeet (set directly, the app cannot turn a published one back)
reset role;
update public.cubemeets set status = 'draft', published_at = null where id = current_setting('test.meet')::uuid;
set local role authenticated;
select throws_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'nobody resets a person in a draft');
select throws_ok(
  $$select public.reset_round_solves(current_setting('test.r1')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'nobody resets a round of a draft');

-- A concluded Cubemeet
reset role;
update public.cubemeets set status = 'concluded', published_at = now() where id = current_setting('test.meet')::uuid;
set local role authenticated;
select throws_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'invalid_status', 'no person is reset after conclusion');
select throws_ok(
  $$select public.reset_round_solves(current_setting('test.r1')::uuid)$$,
  'P0001', 'invalid_status', 'no round is reset after conclusion');
reset role;
update public.cubemeets set status = 'ongoing' where id = current_setting('test.meet')::uuid;
set local role authenticated;

-- One person
select throws_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff')$$,
  'P0001', 'not_in_round', 'someone outside the round cannot be reset');
select lives_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'an organizer resets carol');
select is(
  (select count(*) from public.cubemeet_solves
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  0::bigint, 'all of carol''s solves in the round are gone, a DNS too');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  1::bigint, 'carol stays in the round');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  1::bigint, 'erin''s solve stays');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r2')::uuid),
  1::bigint, 'carol''s solve in another round stays');
select lives_ok(
  $$select public.reset_person_solves(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'resetting a person with no solves succeeds');

-- The whole round, once it is Completed
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.set_round_status(current_setting('test.r1')::uuid, 'completed');
select lives_ok(
  $$select public.reset_round_solves(current_setting('test.r1')::uuid)$$,
  'the creator resets a Completed round');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  0::bigint, 'the round has no solves');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r1')::uuid),
  2::bigint, 'the entries stay');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r2')::uuid),
  1::bigint, 'the other round keeps its solves');
select lives_ok(
  $$select public.reset_round_solves(current_setting('test.r1')::uuid)$$,
  'resetting an empty round succeeds');

-- An ended event
select public.set_round_status(current_setting('test.r2')::uuid, 'completed');
select public.end_event(current_setting('test.meet')::uuid, '222');
select throws_ok(
  $$select public.reset_person_solves(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'event_ended', 'no person is reset in an ended event');
select throws_ok(
  $$select public.reset_round_solves(current_setting('test.r2')::uuid)$$,
  'P0001', 'event_ended', 'no round of an ended event is reset');

select * from finish();
rollback;
