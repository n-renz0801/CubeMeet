begin;

select plan(24);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_sc', 'Alice', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_sc', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_sc', 'Erin', 'test');

select is(has_function_privilege('anon', 'public.add_round_scrambles(uuid, text[])', 'execute'),
  false, 'anon cannot add scrambles');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok($$select * from public.scrambles$$, '42501', null, 'the table is not readable directly');
select public.save_cubemeet(null, true, 0::smallint, 'Sc Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null);
select set_config('test.meet', (select id::text from public.cubemeets where name = 'Sc Meet'), true);
select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333']);
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);

select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok($$select public.add_round_scrambles(current_setting('test.r1')::uuid, array['R U'])$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot add scrambles');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok($$select public.add_round_scrambles(current_setting('test.r1')::uuid, array['R U', 'R U Q'])$$,
  'P0001', 'invalid_scramble:2', 'a bad line is named');
select is((select count(*) from public.list_round_scrambles(current_setting('test.r1')::uuid)),
  0::bigint, 'nothing was saved');
select lives_ok($$select public.add_round_scrambles(current_setting('test.r1')::uuid,
  array['R U', 'R F', 'R D', 'R L', 'R B', 'U R', 'U F'])$$, 'seven scrambles are added');
select is((select count(*) from public.list_round_scrambles(current_setting('test.r1')::uuid)),
  7::bigint, 'the organizer sees all seven');
select is((select count(*) from public.list_round_scrambles(current_setting('test.r1')::uuid)
  where attempt_number is null), 2::bigint, 'two are spares');
select throws_ok($$select public.add_round_scrambles(current_setting('test.r1')::uuid, array['F R', '  R   U '])$$,
  'P0001', 'scramble_used:2', 'a used scramble is refused, whatever the spacing');

select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select count(*) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  0::bigint, 'nothing shows on an Upcoming round');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  'R U,R F,R D,R L,R B', 'every attempt shows once the round has started');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')),
  'R U,R F,R D,R L,R B', 'also on another person''s card');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.replace_round_scramble(current_setting('test.r1')::uuid, 1)$$,
  'attempt 1 is replaced');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  'U R,R F,R D,R L,R B', 'the first spare took its place');
select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  'U R,R F,R D,R L,R B', 'a solved one stays');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok($$select public.replace_round_scramble(current_setting('test.r1')::uuid, 1)$$,
  'P0001', 'attempt_has_time', 'no replacement once someone has a time');
select throws_ok($$select public.give_redo_scramble(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1)$$,
  'P0001', 'attempt_has_time', 'a redo needs the old time deleted');
select lives_ok($$select public.give_redo_scramble(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 2)$$,
  'carol gets a redo scramble');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  'U R,U F,R D,R L,R B', 'carol sees her redo scramble');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')),
  'U R,R F,R D,R L,R B', 'others keep the shared set');
select throws_ok($$select public.give_redo_scramble(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 2)$$,
  'P0001', 'no_spare', 'the spares are used up');

select public.set_round_status(current_setting('test.r1')::uuid, 'completed');
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')),
  'U R,U F,R D,R L,R B', 'a Completed round keeps showing them');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.reopen_event(current_setting('test.meet')::uuid, '333');
select public.remove_round(current_setting('test.r1')::uuid);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select throws_ok($$select public.add_round_scrambles(current_setting('test.r2')::uuid, array['R U'])$$,
  'P0001', 'scramble_used:1', 'removing a round does not free its scrambles');

select throws_ok($$select public.add_round_scrambles(current_setting('test.r2')::uuid, array['r  u'])$$,
  'P0001', 'scramble_used:1', 'small letters are the same scramble');

select * from finish();
rollback;
