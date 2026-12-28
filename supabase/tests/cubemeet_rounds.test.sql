begin;

select plan(72);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rd', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_rd', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_rd', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_rd', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon', 'public.add_round(uuid, text, text)', 'execute'),
  false, 'anon cannot execute add_round');
select is(
  has_function_privilege('authenticated', 'public.add_round(uuid, text, text)', 'execute'),
  true, 'authenticated can execute add_round');
select is(
  has_function_privilege('anon', 'public.change_round_format(uuid, text)', 'execute'),
  false, 'anon cannot execute change_round_format');
select is(
  has_function_privilege('authenticated', 'public.change_round_format(uuid, text)', 'execute'),
  true, 'authenticated can execute change_round_format');
select is(
  has_function_privilege('anon', 'public.set_round_status(uuid, text)', 'execute'),
  false, 'anon cannot execute set_round_status');
select is(
  has_function_privilege('authenticated', 'public.set_round_status(uuid, text)', 'execute'),
  true, 'authenticated can execute set_round_status');
select is(
  has_function_privilege('anon', 'public.remove_round(uuid)', 'execute'),
  false, 'anon cannot execute remove_round');
select is(
  has_function_privilege('authenticated', 'public.remove_round(uuid)', 'execute'),
  true, 'authenticated can execute remove_round');
select is(
  has_function_privilege('anon', 'public.list_cubemeet_rounds(uuid)', 'execute'),
  false, 'anon cannot execute list_cubemeet_rounds');
select is(
  has_function_privilege('authenticated', 'public.list_cubemeet_rounds(uuid)', 'execute'),
  true, 'authenticated can execute list_cubemeet_rounds');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select * from public.cubemeet_rounds$$,
  '42501', null, 'anon cannot read the rounds');
select throws_ok(
  $$select public.add_round('00000000-0000-0000-0000-000000000000', '333', 'ao5')$$,
  '42501', null, 'anon cannot add a round');

-- Alice publishes a Cubemeet and saves a draft, appoints Bob and adds two events
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Rounds Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Rounds Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Rounds Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Rounds Test Draft'), true);
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob as an organizer');
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222'])$$,
  'alice adds 3x3 and 2x2');

-- Adding rounds: numbers follow each other per event, formats are kept, rounds start Upcoming
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'alice adds round 1 of 3x3');
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'alice adds round 2 of 3x3');
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '222', 'bo3')$$,
  'alice adds round 1 of 2x2');
select is(
  (select string_agg(round_number::text, ',' order by round_number)
    from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  '1,2', 'the rounds of 3x3 are numbered 1 and 2');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where status = 'upcoming'),
  3::bigint, 'every new round starts Upcoming');
select is(
  (select solve_format from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '222'),
  'bo3', 'the chosen format is kept');

-- Refused adds change nothing
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '444', 'ao5')$$,
  'P0001', 'event_not_found', 'an event that is not on the Cubemeet has no rounds');
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao7')$$,
  'P0001', 'invalid_format', 'an unknown format is refused');
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', null)$$,
  'P0001', 'invalid_format', 'a missing format is refused');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)),
  3::bigint, 'the refused adds changed nothing');

-- Status changes by hand once the Cubemeet is Ongoing; the event status follows (PRD 7.1)
select public.start_cubemeet(current_setting('test.meet')::uuid);
select lives_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 1), 'ongoing')$$,
  'round 1 of 3x3 becomes Ongoing');
select is(
  (select distinct event_status from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  'ongoing', 'the event is Ongoing while a round is Ongoing');
select lives_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 1), 'completed')$$,
  'round 1 of 3x3 becomes Completed');
select is(
  (select distinct event_status from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  'ongoing', 'a Completed round with an Upcoming round after it counts as Ongoing');
select lives_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 2), 'completed')$$,
  'round 2 of 3x3 becomes Completed');
select is(
  (select distinct event_status from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  'completed', 'the event is Completed when every round is Completed');
-- That also ended it, which locks its rounds.
select public.reopen_event(current_setting('test.meet')::uuid, '333');
select is(
  (select distinct event_status from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '222'),
  'upcoming', 'an event whose rounds are all Upcoming is Upcoming');
select lives_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 2), 'upcoming')$$,
  'a Completed round can go back to Upcoming');
select is(
  (select status from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333' and round_number = 2),
  'upcoming', 'the status went back');
select throws_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 1), 'live')$$,
  'P0001', 'invalid_round_status', 'an unknown round status is refused');
select throws_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 1), null)$$,
  'P0001', 'invalid_round_status', 'a missing round status is refused');

-- Changing the format
select lives_ok(
  $$select public.change_round_format((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222'), 'mo3')$$,
  'alice changes the format of 2x2 round 1');
select is(
  (select solve_format from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '222'),
  'mo3', 'the new format is kept');
select throws_ok(
  $$select public.change_round_format((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222'), 'xx')$$,
  'P0001', 'invalid_format', 'an unknown format is refused on change');

-- Removing: only the last round of an event
select throws_ok(
  $$select public.remove_round((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 1))$$,
  'P0001', 'not_last_round', 'a round that is not the last one cannot be removed');
select lives_ok(
  $$select public.remove_round((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '333' and round_number = 2))$$,
  'the last round of 3x3 can be removed');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  1::bigint, 'one round of 3x3 is left');
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'a new round of 3x3 can be added again');
select is(
  (select string_agg(round_number::text, ',' order by round_number)
    from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '333'),
  '1,2', 'the numbers are 1 and 2 again');

-- Bob is an organizer: he can add, change, set a status and remove
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '222', 'bo1')$$,
  'bob adds round 2 of 2x2');
select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222' and round_number = 1), 'completed');
select lives_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222' and round_number = 2), 'ongoing')$$,
  'bob sets round 2 of 2x2 Ongoing');
select lives_ok(
  $$select public.remove_round((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222' and round_number = 2))$$,
  'bob removes round 2 of 2x2');
-- Round 1 is the last one now and Completed: the event ended.
select public.reopen_event(current_setting('test.meet')::uuid, '222');
select lives_ok(
  $$select public.change_round_format((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222' and round_number = 1), 'bo2')$$,
  'bob changes the format of 2x2 round 1');

-- Carol is a stranger: she can read the rounds but not change them
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot add a round');
select throws_ok(
  $$select public.change_round_format((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222'), 'bo1')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot change a format');
select throws_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222'), 'ongoing')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot set a round status');
select throws_ok(
  $$select public.remove_round((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where event_code = '222'))$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot remove a round');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)),
  3::bigint, 'a stranger can read the rounds of a published Cubemeet');
select throws_ok(
  $$insert into public.cubemeet_rounds (cubemeet_id, event_code, round_number, solve_format)
    values (current_setting('test.meet')::uuid, '333', 9, 'ao5')$$,
  '42501', null, 'nobody inserts round rows directly');
select throws_ok(
  $$delete from public.cubemeet_rounds where cubemeet_id = current_setting('test.meet')::uuid$$,
  '42501', null, 'nobody deletes round rows directly');

-- Drafts, missing Cubemeets and rounds, and deleted profiles
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round(current_setting('test.draft')::uuid, '333', 'ao5')$$,
  'P0001', 'cubemeet_not_found', 'a draft has no rounds');
select throws_ok(
  $$select public.add_round('00000000-0000-0000-0000-000000000000', '333', 'ao5')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist has no rounds');
select throws_ok(
  $$select public.set_round_status('00000000-0000-0000-0000-000000000000', 'ongoing')$$,
  'P0001', 'round_not_found', 'a round that does not exist cannot get a status');
select throws_ok(
  $$select public.remove_round('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'round_not_found', 'a round that does not exist cannot be removed');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'P0001', 'not_signed_in', 'a deleted profile cannot add a round');

-- Removing an event removes its rounds
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '222')$$,
  'alice removes the 2x2 event');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)
    where event_code = '222'),
  0::bigint, 'removing an event removes its rounds');

-- Concluded: no changes, but the rounds stay readable
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')$$,
  'P0001', 'invalid_status', 'a round of a concluded Cubemeet cannot be added');
select throws_ok(
  $$select public.change_round_format((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where round_number = 1), 'bo1')$$,
  'P0001', 'invalid_status', 'a format of a concluded Cubemeet cannot change');
select throws_ok(
  $$select public.set_round_status((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where round_number = 1), 'ongoing')$$,
  'P0001', 'invalid_status', 'a round status of a concluded Cubemeet cannot change');
select throws_ok(
  $$select public.remove_round((select round_id from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where round_number = 2))$$,
  'P0001', 'invalid_status', 'a round of a concluded Cubemeet cannot be removed');
select is(
  (select count(*) from public.list_cubemeet_rounds(current_setting('test.meet')::uuid)),
  2::bigint, 'the rounds of a concluded Cubemeet stay readable');

-- Deleting a Cubemeet deletes its rounds
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Rounds Delete Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a second Cubemeet');
select set_config('test.meet2',
  (select id::text from public.cubemeets where name = 'Rounds Delete Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet2')::uuid, array['333'])$$,
  'alice adds 3x3 to the second Cubemeet');
select lives_ok(
  $$select public.add_round(current_setting('test.meet2')::uuid, '333', 'ao5')$$,
  'alice adds a round to the second Cubemeet');
reset role;
delete from public.cubemeets where id = current_setting('test.meet2')::uuid;
select is(
  (select count(*) from public.cubemeet_rounds
    where cubemeet_id = current_setting('test.meet2')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its rounds');

select * from finish();
rollback;
