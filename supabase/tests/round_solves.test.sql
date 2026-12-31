begin;

select plan(122);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_sv', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_sv', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_sv', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_sv', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_sv', 'Frank', 'test'),
  ('99999999-9999-9999-9999-999999999999', 'gina_sv', 'Gina', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_sv', 'Dave', 'test', now());

-- Permissions and the format helper (as the test owner)
select is(
  has_function_privilege('anon', 'public.save_solve(uuid, uuid, integer, text, integer, text)', 'execute'),
  false, 'anon cannot execute save_solve');
select is(
  has_function_privilege('authenticated', 'public.save_solve(uuid, uuid, integer, text, integer, text)', 'execute'),
  true, 'authenticated can execute save_solve');
select is(
  has_function_privilege('anon', 'public.delete_solve(uuid, uuid, integer)', 'execute'),
  false, 'anon cannot execute delete_solve');
select is(
  has_function_privilege('authenticated', 'public.delete_solve(uuid, uuid, integer)', 'execute'),
  true, 'authenticated can execute delete_solve');
select is(
  has_function_privilege('anon', 'public.add_round_entry(uuid, uuid)', 'execute'),
  false, 'anon cannot execute add_round_entry');
select is(
  has_function_privilege('authenticated', 'public.add_round_entry(uuid, uuid)', 'execute'),
  true, 'authenticated can execute add_round_entry');
select is(
  has_function_privilege('anon', 'public.remove_round_entry(uuid, uuid)', 'execute'),
  false, 'anon cannot execute remove_round_entry');
select is(
  has_function_privilege('authenticated', 'public.remove_round_entry(uuid, uuid)', 'execute'),
  true, 'authenticated can execute remove_round_entry');
select is(
  has_function_privilege('authenticated', 'public.cubemeet_solve_access(uuid, uuid)', 'execute'),
  false, 'the app cannot call the shared rights check');
select is(
  public.cubemeet_format_attempts('bo5'), 5::smallint, 'Best of 5 has five attempts');
select is(
  public.cubemeet_format_attempts('bo2'), 2::smallint, 'Best of 2 has two attempts');
select ok(
  public.cubemeet_format_attempts('xx') is null, 'an unknown format has no attempts');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select * from public.cubemeet_solves$$,
  '42501', null, 'anon cannot read the solves');
select throws_ok(
  $$select * from public.cubemeet_round_entries$$,
  '42501', null, 'anon cannot read the round entries');
select throws_ok(
  $$select public.save_solve('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', 1, 'time', 1000, 'none')$$,
  '42501', null, 'anon cannot save a solve');

-- Alice publishes a Cubemeet with 3x3 and 2x2 and appoints Bob (an organizer, not registered)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Sv Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Sv Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222'])$$,
  'alice adds 3x3 and 2x2');
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'alice registers for 3x3');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'carol registers for 3x3');
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['222']::text[])$$,
  'erin registers for 2x2');

-- Round 1 fills itself with everyone registered for the event
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'bo3')::text, true);
select set_config('test.r3', public.add_round(current_setting('test.meet')::uuid, '222', 'ao5')::text, true);
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r1')::uuid),
  2::bigint, 'round 1 of 3x3 holds everyone registered for 3x3');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r2')::uuid),
  0::bigint, 'round 2 is not filled automatically');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r3')::uuid),
  1::bigint, 'round 1 of 2x2 holds the one person registered for 2x2');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  0::bigint, 'erin is not in the 3x3 round');

-- A late registrant joins round 1
select set_config('request.jwt.claims',
  '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'gina registers late for 3x3');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r1')::uuid
      and profile_id = '99999999-9999-9999-9999-999999999999'),
  1::bigint, 'a late registrant joins round 1');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r2')::uuid
      and profile_id = '99999999-9999-9999-9999-999999999999'),
  0::bigint, 'a late registrant does not join round 2');

-- Who may write solves: a participant only on an Ongoing round, an organizer also on a Completed one
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 987, 'none')$$,
  'P0001', 'round_not_open', 'a participant cannot save on an Upcoming round');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1234, 'none')$$,
  'P0001', 'round_not_open', 'an organizer cannot save on an Upcoming round either');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$,
  'round 1 becomes Ongoing');
select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1234, 'none');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, 'time', 1000, 'plus2')$$,
  'a participant saves a solve for someone else on an Ongoing round');
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 987, 'none')$$,
  'a participant saves their own solve');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  3::bigint, 'three solves are saved');
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, 'time', 1100, 'none')$$,
  'a participant edits a solve');
select is(
  (select centiseconds from public.cubemeet_solves
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and attempt_number = 2),
  1100, 'the edit is stored');
select ok(
  (select penalty = 'none' from public.cubemeet_solves
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and attempt_number = 2),
  'the edit replaced the penalty');
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 2, 'dnf', 500, 'plus2')$$,
  'a DNF can be saved');
select ok(
  (select result_kind = 'dnf' and centiseconds is null and penalty = 'none' from public.cubemeet_solves
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and attempt_number = 2),
  'a DNF keeps no time and no penalty');

-- DNS is for organizers
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'dns')$$,
  'P0001', 'not_allowed', 'a participant cannot mark DNS');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'dns')$$,
  'an organizer marks DNS');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'time', 1500, 'none')$$,
  'P0001', 'not_allowed', 'a participant cannot change a DNS');
select throws_ok(
  $$select public.delete_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3)$$,
  'P0001', 'not_allowed', 'a participant cannot delete a DNS');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'time', 2000, 'none')$$,
  'an organizer corrects a DNS to a time');

-- Input checks
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 6, 'time', 1000, 'none')$$,
  'P0001', 'invalid_attempt', 'attempt 6 does not exist');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 0, 'time', 1000, 'none')$$,
  'P0001', 'invalid_attempt', 'attempt 0 does not exist');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'win', 1000, 'none')$$,
  'P0001', 'invalid_kind', 'an unknown kind is refused');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', null, 'none')$$,
  'P0001', 'invalid_time', 'a time needs a value');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 0, 'none')$$,
  'P0001', 'invalid_time', 'a time of zero is refused');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 8640000, 'none')$$,
  'P0001', 'invalid_time', 'a time of a day or more is refused');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 1000, 'plus4')$$,
  'P0001', 'invalid_penalty', 'an unknown penalty is refused');
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1000, 'none')$$,
  'P0001', 'not_in_round', 'a person who is not in the round has no solves');
select throws_ok(
  $$select public.save_solve('00000000-0000-0000-0000-000000000000', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none')$$,
  'P0001', 'round_not_found', 'a round that does not exist has no solves');
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 1000, 'none')$$,
  'P0001', 'cubemeet_not_found', 'a person who is not registered cannot save');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 1000, 'none')$$,
  'P0001', 'not_signed_in', 'a deleted profile cannot save');

-- Deleting a solve
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.delete_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2)$$,
  'a participant deletes a solve');
select is(
  (select count(*) from public.cubemeet_solves
    where round_id = current_setting('test.r1')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and attempt_number = 2),
  0::bigint, 'the solve is gone');
select throws_ok(
  $$select public.delete_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2)$$,
  'P0001', 'solve_not_found', 'a solve that is not there cannot be deleted');
select throws_ok(
  $$select public.delete_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 9)$$,
  'P0001', 'invalid_attempt', 'an attempt that does not exist cannot be deleted');

-- Everyone who can read the Cubemeet can read the solves; nobody writes the tables directly
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  4::bigint, 'a stranger reads the submitted solves of a published Cubemeet');
select throws_ok(
  $$insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds)
    values (current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 5, 'time', 1000)$$,
  '42501', null, 'nobody inserts solve rows directly');

-- Entries by hand
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot add a round entry');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'round_not_started', 'nobody is put into round 2 before it starts');
select throws_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')$$,
  'P0001', 'not_registered_for_event', 'a person must be registered for the event');
select public.set_round_status(current_setting('test.r1')::uuid, 'completed');
select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing');
select lives_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'an organizer puts carol into round 2');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r2')::uuid),
  1::bigint, 'round 2 has one entry');
select lives_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'adding the same person again is harmless');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r2')::uuid),
  1::bigint, 'still one entry');
select throws_ok(
  $$select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 1000, 'none')$$,
  'P0001', 'invalid_attempt', 'Best of 3 has no fourth attempt');
-- alice waits in the round, so it does not finish with the last time of carol.
select public.add_round_entry(current_setting('test.r2')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', n, 'time', 1000, 'none')
from generate_series(1, 2) n;
select lives_ok(
  $$select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'time', 900, 'none')$$,
  'Best of 3 accepts a third attempt');
select lives_ok(
  $$select public.change_round_format(current_setting('test.r2')::uuid, 'bo5')$$,
  'round 2 changes to Best of 5');
select is(
  (select solve_format from public.cubemeet_rounds where id = current_setting('test.r2')::uuid),
  'bo5', 'Best of 5 is stored');
select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'time', 1000, 'none');
select lives_ok(
  $$select public.save_solve(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 5, 'time', 800, 'none')$$,
  'Best of 5 accepts a fifth attempt');
select throws_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '333', 'bo4')$$,
  'P0001', 'invalid_format', 'Best of 4 is not a format');
select lives_ok(
  $$select public.remove_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'an organizer takes carol out of round 2');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r2')::uuid),
  0::bigint, 'taking someone out deletes their solves in that round');
select lives_ok(
  $$select public.remove_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'taking out someone who is not in the round counts as done');
select public.remove_round_entry(current_setting('test.r2')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

-- A Completed round (who opens it again is in latecomers.test.sql)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.set_round_status(current_setting('test.r3')::uuid, 'completed')$$,
  'round 1 of 2x2 is Completed');
select set_config('request.jwt.claims',
  '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
select lives_ok(
  $$select public.set_my_events(current_setting('test.meet')::uuid, array['333', '222']::text[])$$,
  'gina adds 2x2 after its round 1 is Completed');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r3')::uuid
      and profile_id = '99999999-9999-9999-9999-999999999999'),
  1::bigint, 'a late registrant is put into a Completed round 1');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.set_round_status(current_setting('test.r3')::uuid, 'completed');
select public.reopen_event(current_setting('test.meet')::uuid, '222');
select set_config('request.jwt.claims',
  '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r3')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1500, 'none')$$,
  'a participant can save on a Completed round');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r3')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1500, 'none')$$,
  'an organizer can correct a Completed round');
select throws_ok(
  $$select public.add_round_entry(current_setting('test.r3')::uuid, '99999999-9999-9999-9999-999999999999')$$,
  'P0001', 'round_one_automatic', 'nobody is put into round 1 by hand');
select is(
  (select count(*) from public.cubemeet_round_entries
    where round_id = current_setting('test.r3')::uuid
      and profile_id = '99999999-9999-9999-9999-999999999999'),
  1::bigint, 'gina is in it all the same');

-- An ended event locks its entries, not its solves
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '222')$$,
  'alice ends 2x2');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r3')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, 'time', 1600, 'none')$$,
  'the solves of an ended event can still be saved');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.reopen_event(current_setting('test.meet')::uuid, '222')$$,
  'alice reopens 2x2');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_solve(current_setting('test.r3')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, 'time', 1600, 'none')$$,
  'solves can be saved again after the event is reopened');

-- Everything that removes a person or a round also removes the entries and solves
select lives_ok(
  $$select public.save_solve(current_setting('test.r1')::uuid, '99999999-9999-9999-9999-999999999999', 1, 'time', 1700, 'none')$$,
  'a solve is saved for gina');
select set_config('request.jwt.claims',
  '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'gina withdraws');
select is(
  (select count(*) from public.cubemeet_round_entries
    where profile_id = '99999999-9999-9999-9999-999999999999'),
  0::bigint, 'withdrawing deletes the entries');
select is(
  (select count(*) from public.cubemeet_solves
    where profile_id = '99999999-9999-9999-9999-999999999999'),
  0::bigint, 'withdrawing deletes the solves');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.set_my_events(current_setting('test.meet')::uuid, array['222']::text[])$$,
  'carol drops 3x3');
select is(
  (select count(*) from public.cubemeet_round_entries
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and event_code = '333'),
  0::bigint, 'dropping an event deletes the entries');
select is(
  (select count(*) from public.cubemeet_solves
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  0::bigint, 'dropping an event deletes the solves');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '222')$$,
  'an organizer removes erin from 2x2');
select is(
  (select count(*) from public.cubemeet_round_entries
    where profile_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  0::bigint, 'removing someone from an event deletes the entries');
select is(
  (select count(*) from public.cubemeet_solves
    where profile_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  0::bigint, 'removing someone from an event deletes the solves');
select lives_ok(
  $$select public.add_round_entry(current_setting('test.r2')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'alice is put into round 2');
select lives_ok(
  $$select public.save_solve(current_setting('test.r2')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 700, 'none')$$,
  'a solve is saved in round 2');
select lives_ok(
  $$select public.remove_round(current_setting('test.r2')::uuid)$$,
  'round 2 is removed');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r2')::uuid),
  0::bigint, 'removing a round deletes its entries');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r2')::uuid),
  0::bigint, 'removing a round deletes its solves');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '333')$$,
  'alice removes the 3x3 event');
select is(
  (select count(*) from public.cubemeet_round_entries where round_id = current_setting('test.r1')::uuid),
  0::bigint, 'removing an event deletes its entries');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r1')::uuid),
  0::bigint, 'removing an event deletes its solves');

-- A concluded Cubemeet: nothing changes
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Sv Done', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a second Cubemeet');
select set_config('test.meet2',
  (select id::text from public.cubemeets where name = 'Sv Done'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet2')::uuid, array['333'])$$,
  'alice adds 3x3 to it');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet2')::uuid, array['333']::text[])$$,
  'alice registers for it');
select set_config('test.r4', public.add_round(current_setting('test.meet2')::uuid, '333', 'ao5')::text, true);
select public.start_cubemeet(current_setting('test.meet2')::uuid);
select public.set_round_status(current_setting('test.r4')::uuid, 'ongoing');
select lives_ok(
  $$select public.save_solve(current_setting('test.r4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1000, 'none')$$,
  'alice saves a solve');
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet2')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_solve(current_setting('test.r4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, 'time', 1000, 'none')$$,
  'P0001', 'invalid_status', 'nothing is saved after conclusion');
select throws_ok(
  $$select public.delete_solve(current_setting('test.r4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1)$$,
  'P0001', 'invalid_status', 'nothing is deleted after conclusion');
select throws_ok(
  $$select public.add_round_entry(current_setting('test.r4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'invalid_status', 'no entry is added after conclusion');
select throws_ok(
  $$select public.remove_round_entry(current_setting('test.r4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'invalid_status', 'no entry is removed after conclusion');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r4')::uuid),
  1::bigint, 'the solves of a concluded Cubemeet stay readable');

-- Deleting a Cubemeet deletes its entries and solves
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Sv Delete', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a third Cubemeet');
select set_config('test.meet3',
  (select id::text from public.cubemeets where name = 'Sv Delete'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet3')::uuid, array['333'])$$,
  'alice adds 3x3 to the third');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet3')::uuid, array['333']::text[])$$,
  'alice registers for the third');
select set_config('test.r5', public.add_round(current_setting('test.meet3')::uuid, '333', 'ao5')::text, true);
select public.start_cubemeet(current_setting('test.meet3')::uuid);
select public.set_round_status(current_setting('test.r5')::uuid, 'ongoing');
select lives_ok(
  $$select public.save_solve(current_setting('test.r5')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1000, 'none')$$,
  'alice saves a solve in the third');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.meet3')::uuid)$$,
  'alice deletes the third Cubemeet');
reset role;
select is(
  (select count(*) from public.cubemeet_round_entries where cubemeet_id = current_setting('test.meet3')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its entries');
select is(
  (select count(*) from public.cubemeet_solves where round_id = current_setting('test.r5')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its solves');

select * from finish();
rollback;
