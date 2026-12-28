begin;

select plan(37);

-- D3: start the next round in one step. alice organizes, bob to erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_sn', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_sn', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_sn', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_sn', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_sn', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_sn', 'Frank', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'sn Meet', null, 'none',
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
select pg_temp.be('e');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.set_round_qualification(pg_temp.round(1), 'top_n', 2);
select is(has_function_privilege('anon', 'public.start_next_round(uuid, uuid[], uuid[])', 'execute'), false, 'visitors cannot start');
select is(has_function_privilege('authenticated', 'public.cubemeet_save_advancement(uuid, uuid[])', 'execute'), false, 'the app cannot call the helper');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'cubemeet_not_started', 'not before the Cubemeet starts');
select public.start_cubemeet(pg_temp.meet());
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'round_not_started', 'not before round 1 starts');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'nobody_advances', 'not without a result');
select pg_temp.time_(1, 'b', 1, 900);
select pg_temp.time_(1, 'c', 1, 1000);
select pg_temp.time_(1, 'd', 1, 1100);
select pg_temp.be('c');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'cubemeet_not_found', 'a participant cannot');
select pg_temp.be('f');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'cubemeet_not_found', 'nor a stranger');
select pg_temp.be('a');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('b'))$$, 'P0001', 'wrong_count', 'one place is free');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('b'), pg_temp.ids('c'))$$, 'P0001', 'wrong_count', 'naming who is left out does not free a place in a Top 2');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bcd'))$$, 'P0001', 'wrong_count', 'one too many');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bb'))$$, 'P0001', 'wrong_count', 'the same person twice');
select throws_ok($$select public.start_next_round(pg_temp.round(1), null)$$, 'P0001', 'wrong_count', 'no list');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bf'))$$, 'P0001', 'not_in_round', 'someone who is not in the round');
select throws_ok($$select public.start_next_round(pg_temp.id('f'), pg_temp.ids('bc'))$$, 'P0001', 'round_not_found', 'no such round');
select is(pg_temp.status(1), 'ongoing', 'nothing changed so far');
select lives_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bd'))$$, 'alice swaps carol for dave and starts, with erin not done');
select is(pg_temp.status(1), 'completed', 'round 1 is closed');
select is(pg_temp.status(2), 'ongoing', 'round 2 is live');
select is(pg_temp.who(2), 'bd', 'with bob and dave');
select is((select advancement_confirmed_at is not null from public.cubemeet_rounds where id = pg_temp.round(1)), true, 'the list is saved');
select is(pg_temp.ended(), false, 'the event goes on');
select throws_ok($$select public.start_next_round(pg_temp.round(1), pg_temp.ids('bc'))$$, 'P0001', 'next_round_started', 'a second organizer is too late');
select throws_ok($$select public.start_next_round(pg_temp.round(2), pg_temp.ids('bd'))$$, 'P0001', 'no_next_round', 'there is nothing after the last round');
reset role;
select is((select string_agg(left(user_id::text, 1), '' order by user_id) from public.notifications where type = 'advanced_to_round' and round_number = 2), 'bd', 'each of them is told once');
set local role authenticated;

-- A tie at the cut adds a place, and a round that finished by itself
select pg_temp.time_(2, 'b', 1, 900);
select pg_temp.time_(2, 'd', 1, 900);
select public.set_round_qualification(pg_temp.round(2), 'top_n', 1);
select public.add_round(pg_temp.meet(), '333', 'bo1');
select throws_ok($$select public.start_next_round(pg_temp.round(2), pg_temp.ids('b'))$$, 'P0001', 'wrong_count', 'a tie adds a place');
select lives_ok($$select public.start_next_round(pg_temp.round(2), pg_temp.ids('bd'))$$, 'both go on');
select is(pg_temp.status(3), 'ongoing', 'the Final is live');
select pg_temp.time_(3, 'b', 1, 800);
select pg_temp.time_(3, 'd', 1, 900);
select is(pg_temp.ended(), true, 'it ends the event as before');

-- Everyone advances: people can be left out
select pg_temp.be('a');
select public.add_cubemeet_events(pg_temp.meet(), array['222']);
select public.add_round(pg_temp.meet(), '222', 'bo1');
select public.add_round(pg_temp.meet(), '222', 'bo1');
select pg_temp.be('b');
select public.set_my_events(pg_temp.meet(), array['333', '222']);
select pg_temp.be('c');
select public.set_my_events(pg_temp.meet(), array['333', '222']);
select pg_temp.be('d');
select public.set_my_events(pg_temp.meet(), array['333', '222']);
select pg_temp.be('e');
select public.set_my_events(pg_temp.meet(), array['333', '222']);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1, '222'), 'ongoing');
select pg_temp.time_(1, 'b', 1, 900, '222');
select pg_temp.time_(1, 'c', 1, 1000, '222');
select pg_temp.time_(1, 'd', 1, 1100, '222');
select throws_ok($$select public.start_next_round(pg_temp.round(1, '222'), pg_temp.ids('bc'))$$, 'P0001', 'wrong_count', 'dave is missing and nobody said so');
select throws_ok($$select public.start_next_round(pg_temp.round(1, '222'), '{}'::uuid[], pg_temp.ids('bcd'))$$, 'P0001', 'wrong_count', 'someone has to go on');
select throws_ok($$select public.start_next_round(pg_temp.round(1, '222'), null, pg_temp.ids('bcd'))$$, 'P0001', 'wrong_count', 'a missing list is refused');
select throws_ok($$select public.start_next_round(pg_temp.round(1, '222'), pg_temp.ids('bcde'))$$, 'P0001', 'wrong_count', 'more people than results');
select lives_ok($$select public.start_next_round(pg_temp.round(1, '222'), pg_temp.ids('bc'), pg_temp.ids('d'))$$, 'dave is left out');
select is(pg_temp.who(2, '222'), 'bc', 'bob and carol go on');
select is(pg_temp.status(2, '222'), 'ongoing', 'the round is live');
select is((select count(*)::int from public.list_advancement_changes(pg_temp.round(1, '222'))), 0, 'no card asks for dave');
select pg_temp.time_(1, 'c', 1, 1050, '222');
select is((select count(*)::int from public.list_advancement_changes(pg_temp.round(1, '222'))), 0, 'nor after a correction');

select * from finish();
rollback;
