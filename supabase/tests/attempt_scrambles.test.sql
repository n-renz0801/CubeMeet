begin;

select plan(41);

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
-- The scrambles somebody gets for the attempts of one person.
create function pg_temp.seen(person text) returns text language sql as $$
  select string_agg(attempt_number || ' ' || body, ', ' order by attempt_number)
  from public.list_attempt_scrambles(pg_temp.round(1), pg_temp.id(person))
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
select is(pg_temp.seen('c'), null, 'an organizer sees none before the round starts');
select pg_temp.be('c');
select is(pg_temp.seen('c'), null, 'a participant neither');

-- Once it is live: the first one, for everyone in the Cubemeet
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.be('c');
select is(pg_temp.seen('c'), '1 R U', 'carol sees her first scramble only');
select is(pg_temp.seen('d'), '1 R U', 'and the first one of dave');
select pg_temp.be('e');
select is(pg_temp.seen('c'), '1 R U', 'erin, who is not in the event, sees it');
select pg_temp.be('b');
select is(pg_temp.seen('c'), '1 R U', 'so does an organizer');
select is((select count(*) from public.list_round_scrambles(pg_temp.round(1))), 4::bigint, 'whose own page shows all of them and the spare');
select pg_temp.be('c');
select is((select count(*) from public.list_round_scrambles(pg_temp.round(1))), 0::bigint, 'a participant does not have that page');
select pg_temp.be('f');
select is(pg_temp.seen('c'), null, 'a stranger sees nothing');
select set_config('request.jwt.claims', '{}', true);
select is(pg_temp.seen('c'), null, 'nobody without an account either');
select is(has_function_privilege('anon', 'public.list_attempt_scrambles(uuid, uuid)', 'execute'), false, 'anon cannot call it');

-- No skipping, for participants and organizers
select pg_temp.be('c');
select throws_ok($$select pg_temp.solve(1, 'c', 2)$$, 'P0001', 'earlier_attempt_empty', 'carol cannot start with her second attempt');
select throws_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 3, 'dnf')$$, 'P0001', 'earlier_attempt_empty', 'nor with a DNF on the third');
select throws_ok($$select pg_temp.solve(1, 'c', 4)$$, 'P0001', 'invalid_attempt', 'an attempt the format does not have is still that error');
select pg_temp.be('a');
select throws_ok($$select pg_temp.solve(1, 'c', 2)$$, 'P0001', 'earlier_attempt_empty', 'an organizer cannot skip either');

-- Any result opens the next one
select pg_temp.be('c');
select lives_ok($$select pg_temp.solve(1, 'c', 1)$$, 'carol saves her first time');
select is(pg_temp.seen('c'), '1 R U, 2 R F', 'which opens her second scramble');
select is(pg_temp.seen('d'), '1 R U', 'and none of dave');
select lives_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 2, 'dnf')$$, 'a DNF is a result');
select is(pg_temp.seen('c'), '1 R U, 2 R F, 3 R D', 'that opens the third');
select pg_temp.be('d');
select is(pg_temp.seen('c'), '1 R U, 2 R F, 3 R D', 'dave, who is behind, sees the next one of carol');
select is(pg_temp.seen('d'), '1 R U', 'his own next one is still the first');
select pg_temp.be('a');
select lives_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 1, 'dns')$$, 'an organizer gives dave a DNS');
select is(pg_temp.seen('d'), '1 R U, 2 R F', 'which opens his second');

-- A redo scramble
select pg_temp.be('b');
select public.give_redo_scramble(pg_temp.round(1), pg_temp.id('d'), 2);
select pg_temp.be('c');
select is(pg_temp.seen('d'), '1 R U, 2 R L', 'carol sees the redo scramble of dave');
select is(pg_temp.seen('c'), '1 R U, 2 R F, 3 R D', 'her own stay the shared ones');

-- Changing and removing
select lives_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 900, 'plus2')$$, 'a saved time can be changed');
select lives_ok($$select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 1)$$, 'and an earlier one removed');
select is(pg_temp.seen('c'), '1 R U, 2 R F', 'it is the next one again, the later one stays');
select throws_ok($$select pg_temp.solve(1, 'c', 3)$$, 'P0001', 'earlier_attempt_empty', 'the third waits for it');
select lives_ok($$select pg_temp.solve(1, 'c', 2)$$, 'the later one can still be changed');
select lives_ok($$select pg_temp.solve(1, 'c', 1)$$, 'the gap is filled');
select is(pg_temp.seen('c'), '1 R U, 2 R F, 3 R D', 'and the third is open again');

-- Times from before this rule can have gaps
reset role;
delete from public.cubemeet_solves where round_id = pg_temp.round(1) and profile_id = pg_temp.id('c');
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
values (pg_temp.round(1), pg_temp.id('c'), 3, 'time', 1200, 'none');
set local role authenticated;
select is(pg_temp.seen('c'), '1 R U, 3 R D', 'an old gap shows the first empty one and the saved one');
select lives_ok($$select pg_temp.solve(1, 'c', 3)$$, 'the saved one can be changed');
select throws_ok($$select pg_temp.solve(1, 'c', 2)$$, 'P0001', 'earlier_attempt_empty', 'the gap is filled in order');
select lives_ok($$select pg_temp.solve(1, 'c', 1)$$, 'first the first');
select lives_ok($$select pg_temp.solve(1, 'c', 2)$$, 'then the second');
select is(pg_temp.seen('c'), '1 R U, 2 R F, 3 R D', 'with every result in, all of hers show');

-- Finished
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'completed');
select pg_temp.be('c');
select is(pg_temp.seen('d'), '1 R U, 2 R L, 3 R D', 'a finished round shows all to people in the Cubemeet');
select pg_temp.be('f');
select is(pg_temp.seen('d'), '1 R U', 'other people see the solved ones only');

select * from finish();
rollback;
