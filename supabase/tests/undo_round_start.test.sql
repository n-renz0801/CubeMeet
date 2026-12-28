begin;

select plan(29);

-- D4: undo the start of a round. alice organizes, bob, carol and dave take part.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_un', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_un', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_un', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_un', 'Dave', 'test');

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
create function pg_temp.time_(number integer, person text, attempt integer, cs integer, event text default '333')
returns void language sql as $$
  select public.save_solve(pg_temp.round(number, event), pg_temp.id(person), attempt, 'time', cs)
$$;
create function pg_temp.who(number integer, event text default '333') returns text language sql as $$
  select string_agg(left(profile_id::text, 1), '' order by profile_id)
  from public.cubemeet_round_entries where round_id = pg_temp.round(number, event)
$$;
create function pg_temp.ids(people text) returns uuid[] language sql as $$
  select array_agg(pg_temp.id(x)) from regexp_split_to_table(people, '') x
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'un Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round_scrambles(pg_temp.round(2), array['R U F', 'R U B']);
select public.start_cubemeet(pg_temp.meet());
select is(has_function_privilege('anon', 'public.undo_round_start(uuid)', 'execute'), false, 'visitors cannot undo');
select throws_ok($$select public.undo_round_start(pg_temp.round(1))$$, 'P0001', 'round_not_started', 'there is nothing to undo yet');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select is((select start_undone from public.list_cubemeet_rounds(pg_temp.meet()) where event_code = '333' and round_number = 1), false, 'a first start asks nothing');
select lives_ok($$select public.undo_round_start(pg_temp.round(1))$$, 'the start of round 1');
select is(pg_temp.status(1), 'upcoming', 'it waits again');
select is((select start_undone from public.list_cubemeet_rounds(pg_temp.meet()) where event_code = '333' and round_number = 1), true, 'and remembers it');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select is((select start_undone from public.list_cubemeet_rounds(pg_temp.meet()) where event_code = '333' and round_number = 1), false, 'until it starts');
select pg_temp.time_(1, 'b', 1, 900);
select pg_temp.time_(1, 'c', 1, 1000);
select throws_ok($$select public.undo_round_start(pg_temp.round(1))$$, 'P0001', 'round_has_times', 'not with a time in it');
select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'));
select pg_temp.be('b');
select throws_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'P0001', 'cubemeet_not_found', 'a participant cannot');
select pg_temp.be('a');
select throws_ok($$select public.undo_round_start(pg_temp.round(1))$$, 'P0001', 'round_has_times', 'a finished round keeps its start');
select lives_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'alice undoes round 2');
select is(pg_temp.status(2), 'upcoming', 'round 2 waits');
select is(pg_temp.status(1), 'ongoing', 'round 1 is live again: two people are not done');
select is((select start_undone from public.list_cubemeet_rounds(pg_temp.meet()) where event_code = '333' and round_number = 2), true, 'every organizer can see that it was started before');
select is((select advancement_confirmed_at from public.cubemeet_rounds where id = pg_temp.round(1)), null::timestamptz, 'the list is open again');
select throws_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'P0001', 'round_not_started', 'undone only once');
select lives_ok($$select public.replace_round_scramble(pg_temp.round(2), 1)$$, 'a new first scramble before it starts');
reset role;
select is((select body from public.scrambles where round_id = pg_temp.round(2) and attempt_number = 1 and retired_at is null), 'R U B', 'the spare took its place');
set local role authenticated;
select pg_temp.time_(1, 'd', 1, 1100);
select pg_temp.time_(1, 'a', 1, 1200);
select is(pg_temp.status(1), 'completed', 'round 1 finishes by itself');
select lives_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('abcd'))$$, 'started again');
select is((select start_undone from public.list_cubemeet_rounds(pg_temp.meet()) where event_code = '333' and round_number = 2), false, 'the question is gone');
reset role;
select is((select count(*)::int from public.notifications where type = 'advanced_to_round' and user_id = pg_temp.id('b')), 1, 'bob is not told twice');
set local role authenticated;
select lives_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'undone again');
select is(pg_temp.status(1), 'completed', 'round 1 stays finished: everyone is done');
select throws_ok($$select public.replace_round_scramble(pg_temp.round(2), 1)$$, 'P0001', 'no_spare', 'no spare is left');
select public.add_round_scrambles(pg_temp.round(2), array['R U L']);
select lives_ok($$select public.replace_round_scramble(pg_temp.round(2), 1)$$, 'the phone makes one');
reset role;
select is((select body from public.scrambles where round_id = pg_temp.round(2) and attempt_number = 1 and retired_at is null), 'R U L', 'and it is first now');
set local role authenticated;
select public.start_next_round(pg_temp.round(1), pg_temp.ids('abcd'));
select pg_temp.time_(2, 'b', 1, 900);
select throws_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'P0001', 'round_has_times', 'too late: bob has a time');
select public.delete_solve(pg_temp.round(2), pg_temp.id('b'), 1);
select lives_ok($$select public.undo_round_start(pg_temp.round(2))$$, 'without it, it works again');

select * from finish();
rollback;
