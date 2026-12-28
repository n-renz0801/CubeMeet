begin;

select plan(20);

-- alice created the Cubemeet, bob organizes it, carol, dave and erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ff', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ff', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ff', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_ff', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_ff', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_ff', 'Frank', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'ff Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select public.appoint_organizer(pg_temp.meet(), pg_temp.id('b'));

-- 3x3 has two rounds.
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo2');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select pg_temp.be('c');
select throws_ok($$select pg_temp.solve(1, 'c', 1)$$, 'P0001', 'round_not_open', 'nobody enters times before the round starts');
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.solve(1, 'c', 1);
select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 1, 'dns');
select public.set_round_status(pg_temp.round(1), 'completed');

-- A finished round
select pg_temp.be('d');
select lives_ok($$select pg_temp.solve(1, 'c', 2)$$, 'a participant enters a time of someone else in a finished round');
select lives_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 950, 'plus2')$$, 'and fixes one');
select throws_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 1, 'time', 900)$$, 'P0001', 'not_allowed', 'only an organizer changes a DNS');
select throws_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 2, 'dns')$$, 'P0001', 'not_allowed', 'only an organizer marks a DNS');
select throws_ok($$select public.reset_person_solves(pg_temp.round(1), pg_temp.id('c'))$$, 'P0001', 'cubemeet_not_found', 'only an organizer resets a person');
select throws_ok($$select public.reset_round_solves(pg_temp.round(1))$$, 'P0001', 'cubemeet_not_found', 'only an organizer resets a round');
select pg_temp.be('f');
select throws_ok($$select pg_temp.solve(1, 'c', 1)$$, 'P0001', 'cubemeet_not_found', 'a stranger enters nothing');
select throws_ok($$select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 1)$$, 'P0001', 'cubemeet_not_found', 'a stranger deletes nothing');

-- An ended event
select pg_temp.be('a');
select public.confirm_advancement(pg_temp.round(1), array[pg_temp.id('c')]);
select public.set_round_status(pg_temp.round(2), 'ongoing');
select pg_temp.solve(2, 'c', 1);
select is(pg_temp.ended(), true, 'the event has ended');
select pg_temp.be('d');
select lives_ok($$select public.save_solve(pg_temp.round(2), pg_temp.id('c'), 1, 'time', 800)$$, 'a participant fixes a time of the last round');
select lives_ok($$select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 850)$$, 'and one of the round before it');
select lives_ok($$select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 2)$$, 'and deletes one');
select is((select centiseconds from public.cubemeet_solves where round_id = pg_temp.round(2)), 800, 'the new time is saved');
select pg_temp.be('b');
select lives_ok($$select public.reset_person_solves(pg_temp.round(1), pg_temp.id('c'))$$, 'an organizer resets a person');
select lives_ok($$select public.reset_round_solves(pg_temp.round(1))$$, 'an organizer resets a round');
select lives_ok($$select public.change_round_format(pg_temp.round(1), 'bo1')$$, 'an organizer changes the format');

-- A concluded Cubemeet
select pg_temp.be('a');
select public.conclude_cubemeet(pg_temp.meet());
select throws_ok($$select public.save_solve(pg_temp.round(2), pg_temp.id('c'), 1, 'time', 700)$$, 'P0001', 'invalid_status', 'nothing is fixed any more, not by the creator either');
select throws_ok($$select public.delete_solve(pg_temp.round(2), pg_temp.id('c'), 1)$$, 'P0001', 'invalid_status', 'nothing is deleted any more');
select throws_ok($$select public.reset_round_solves(pg_temp.round(2))$$, 'P0001', 'invalid_status', 'nothing is reset any more');

select * from finish();
rollback;
