-- Nothing of a round can be used before it starts: no solves, no scrambles, for anyone.
begin;

select plan(33);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_lk', 'Alice', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_lk', 'Carol', 'test');

-- Alice runs a Cubemeet with two rounds of 3x3 and one of 2x2; both people compete in 3x3
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.save_cubemeet(null, true, 0::smallint, 'Lk Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null);
select set_config('test.meet', (select id::text from public.cubemeets where name = 'Lk Meet'), true);
select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222']);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select set_config('test.t1', public.add_round(current_setting('test.meet')::uuid, '222', 'bo1')::text, true);

-- An Upcoming Cubemeet
select lives_ok($$select public.add_round_scrambles(current_setting('test.r1')::uuid, array['R U', 'R F'])$$,
  'scrambles can be prepared ahead');
select is((select count(*) from public.list_round_scrambles(current_setting('test.r1')::uuid)), 2::bigint,
  'the organizer can count them');
select is((select count(body) from public.list_round_scrambles(current_setting('test.r1')::uuid)), 0::bigint,
  'but cannot read them');
select is((select count(*) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')), 0::bigint,
  'nor on their own card');
select throws_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$,
  'P0001', 'cubemeet_not_started', 'no round starts before the Cubemeet');
select throws_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'completed')$$,
  'P0001', 'cubemeet_not_started', 'nor is completed');
select throws_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1000, 'none')$$,
  'P0001', 'cubemeet_not_started', 'an organizer records nothing before the Cubemeet starts');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none')$$,
  'P0001', 'cubemeet_not_started', 'nor does a participant');

-- A Cubemeet that still has an Ongoing round from before this rule is locked all the same
reset role;
update public.cubemeet_rounds set status = 'ongoing' where id = current_setting('test.r1')::uuid;
set local role authenticated;
select is((select count(*) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')), 0::bigint,
  'an Upcoming Cubemeet hides the scrambles of an Ongoing round');
select throws_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none')$$,
  'P0001', 'cubemeet_not_started', 'and takes no solves');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(body) from public.list_round_scrambles(current_setting('test.r1')::uuid)), 0::bigint,
  'the organizer does not read them either');
select lives_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'upcoming')$$,
  'such a round can go back to Upcoming');

-- An Ongoing Cubemeet, the round still Upcoming
select public.start_cubemeet(current_setting('test.meet')::uuid);
select is((select count(body) from public.list_round_scrambles(current_setting('test.r1')::uuid)), 0::bigint,
  'an Upcoming round hides its scrambles from organizers');
select is((select count(*) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')), 0::bigint,
  'also on a person''s card');
select throws_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1000, 'none')$$,
  'P0001', 'round_not_open', 'an organizer records nothing in an Upcoming round');
select throws_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'dns')$$,
  'P0001', 'round_not_open', 'not even a DNS');

-- Rounds start in order
select throws_ok($$select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing')$$,
  'P0001', 'previous_round_not_completed', 'round 2 waits while round 1 is Upcoming');
select lives_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$, 'round 1 starts');
select throws_ok($$select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing')$$,
  'P0001', 'previous_round_not_completed', 'round 2 waits while round 1 is Ongoing');
select throws_ok($$select public.set_round_status(current_setting('test.r2')::uuid, 'completed')$$,
  'P0001', 'previous_round_not_completed', 'and cannot be completed either');
select lives_ok($$select public.set_round_status(current_setting('test.t1')::uuid, 'ongoing')$$,
  'another event does not wait');
select is((select count(body) from public.list_round_scrambles(current_setting('test.r1')::uuid)), 2::bigint,
  'the organizer reads the scrambles of an Ongoing round');
select is((select count(*) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')), 1::bigint,
  'also on a person''s card');
select lives_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1000, 'none')$$,
  'solves are recorded in an Ongoing round');
select lives_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'completed')$$, 'round 1 is completed');
select lives_ok($$select public.save_solve(current_setting('test.r1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'time', 1100, 'none')$$,
  'an organizer still corrects a Completed round');
select lives_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$,
  'round 1 can be reopened while round 2 is Upcoming');
select lives_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'completed')$$, 'and completed again');
select lives_ok($$select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing')$$, 'then round 2 starts');
select throws_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$,
  'P0001', 'next_round_started', 'round 1 stays Completed once round 2 has started');
select throws_ok($$select public.set_round_status(current_setting('test.r1')::uuid, 'upcoming')$$,
  'P0001', 'next_round_started', 'and cannot go back to Upcoming');
select is((select status from public.cubemeet_rounds where id = current_setting('test.r1')::uuid), 'completed',
  'the refused changes changed nothing');
select lives_ok($$select public.set_round_status(current_setting('test.r2')::uuid, 'upcoming')$$,
  'the last started round can go back');

select * from finish();
rollback;
