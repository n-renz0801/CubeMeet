begin;

select plan(15);

-- alice created the Cubemeet, bob organizes it, carol, dave and erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_as', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_as', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_as', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_as', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_as', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_as', 'Frank', 'test');

-- Short names for the steps below. `person` is the first letter of a name.
create function pg_temp.id(person text) returns uuid language sql immutable as $$
  select (repeat(person, 8) || '-' || repeat(person, 4) || '-' || repeat(person, 4) || '-'
    || repeat(person, 4) || '-' || repeat(person, 12))::uuid
$$;
create function pg_temp.be(person text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(person), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.meet() returns uuid language sql as $$
  select current_setting('test.meet')::uuid
$$;
create function pg_temp.round(number integer, event text default '333') returns uuid
language sql as $$
  select id from public.cubemeet_rounds
  where cubemeet_id = pg_temp.meet() and event_code = event and round_number = number
$$;
create function pg_temp.status(number integer, event text default '333') returns text
language sql as $$
  select status from public.cubemeet_rounds where id = pg_temp.round(number, event)
$$;
create function pg_temp.ended(event text default '333') returns boolean language sql as $$
  select is_ended from public.list_cubemeet_events(pg_temp.meet()) where code = event
$$;
create function pg_temp.solve(number integer, person text, attempt integer, event text default '333')
returns void language sql as $$
  select public.save_solve(pg_temp.round(number, event), pg_temp.id(person), attempt, 'time', 1000)
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'as Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select public.appoint_organizer(pg_temp.meet(), pg_temp.id('b'));

-- Three attempts and one spare. bob organizes without taking part, erin takes part without 3x3.
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('e');
select public.register_for_cubemeet(pg_temp.meet(), array['222']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo3');
select public.add_round_scrambles(pg_temp.round(1), array['R U', 'R F', 'R D', 'R L']);
select public.start_cubemeet(pg_temp.meet());

-- Before the start
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), null, 'an organizer sees none before the round starts');
select pg_temp.be('c');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), null, 'a participant neither');

-- Once it is live
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.be('c');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), 'R U,R F,R D', 'carol sees all her attempts, also the ones to come');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('d'))), 'R U,R F,R D', 'and the ones of dave');
select pg_temp.be('e');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), 'R U,R F,R D', 'erin, who is not in the event, sees them');
select pg_temp.be('b');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), 'R U,R F,R D', 'so does an organizer');
select is((select count(*) from public.list_round_scrambles(pg_temp.round(1))), 4::bigint, 'who also sees the spare');
select pg_temp.be('c');
select is((select count(*) from public.list_round_scrambles(pg_temp.round(1))), 0::bigint, 'a participant does not');
select pg_temp.be('f');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), null, 'a stranger sees nothing');
select set_config('request.jwt.claims', '{}', true);
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), null, 'nobody without an account either');
select is(has_function_privilege('anon', 'public.list_attempt_scrambles(uuid, uuid)', 'execute'), false, 'anon cannot call it');

-- A redo scramble
select pg_temp.be('b');
select public.give_redo_scramble(pg_temp.round(1), pg_temp.id('c'), 2);
select pg_temp.be('d');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('c'))), 'R U,R L,R D', 'dave sees the redo scramble of carol');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('d'))), 'R U,R F,R D', 'his own stay the shared ones');

-- Finished
select pg_temp.solve(1, 'd', 1);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'completed');
select pg_temp.be('c');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('d'))), 'R U,R F,R D', 'a finished round keeps showing all to people in the Cubemeet');
select pg_temp.be('f');
select is((select string_agg(body, ',' order by attempt_number) from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id('d'))), 'R U', 'other people see the solved ones only');

select * from finish();
rollback;
