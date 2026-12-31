begin;

select plan(43);

-- alice created the Cubemeet, bob organizes it, carol, dave and erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_lc', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_lc', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_lc', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_lc', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_lc', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_lc', 'Frank', 'test');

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
create function pg_temp.time_(number integer, person text, attempt integer, cs integer, event text default '444')
returns void language sql as $$
  select public.save_solve(pg_temp.round(number, event), pg_temp.id(person), attempt, 'time', cs)
$$;
create function pg_temp.changes(event text default '444') returns text language sql as $$
  select string_agg(c.change || ' ' || p.display_name, ', ' order by c.change)
  from public.list_advancement_changes(pg_temp.round(1, event)) c
  join public.profiles p on p.id = c.profile_id
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'lc Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select public.appoint_organizer(pg_temp.meet(), pg_temp.id('b'));

-- 3x3 has two rounds, 2x2 has one. carol is in both.
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '222', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.solve(1, 'c', 1);
select is(pg_temp.status(1), 'completed', 'round 1 is finished');

-- Joining the Cubemeet
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select is((select count(*) from public.cubemeet_round_entries where round_id = pg_temp.round(1) and profile_id = pg_temp.id('d')), 1::bigint, 'dave joins late and is in round 1');
select is(pg_temp.status(1), 'ongoing', 'which is live again');
select is((select count(*) from public.cubemeet_round_entries where round_id = pg_temp.round(1) and profile_id = pg_temp.id('c')), 1::bigint, 'carol is still in it');
select is((select count(*) from public.cubemeet_solves where round_id = pg_temp.round(1)), 1::bigint, 'her time is kept');
select pg_temp.solve(1, 'd', 1);
select is(pg_temp.status(1), 'completed', 'it finishes again with his time');

-- Picking the event later
select pg_temp.be('e');
select public.register_for_cubemeet(pg_temp.meet(), array[]::text[]);
select public.set_my_events(pg_temp.meet(), array['333']);
select is((select count(*) from public.cubemeet_round_entries where round_id = pg_temp.round(1) and profile_id = pg_temp.id('e')), 1::bigint, 'erin picks the event later and is in round 1');
select is(pg_temp.status(1), 'ongoing', 'which is live again');
select pg_temp.solve(1, 'e', 1);

-- Once the next round has started
select pg_temp.be('a');
select public.confirm_advancement(pg_temp.round(1), array[pg_temp.id('c'), pg_temp.id('d')]);
select public.set_round_status(pg_temp.round(2), 'ongoing');
select pg_temp.be('f');
select lives_ok($$select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[])$$, 'frank can still join the event');
select is((select source from public.cubemeet_round_entries where round_id = pg_temp.round(1) and profile_id = pg_temp.id('f')), 'late', 'and is in round 1, marked as late');
select is(pg_temp.status(1), 'completed', 'which stays finished');
select is(pg_temp.status(2), 'ongoing', 'while round 2 goes on');
select is((select count(*) from public.cubemeet_round_entries where round_id = pg_temp.round(2)), 2::bigint, 'with the same people');
select is((select place || ' ' || (my_round ->> 'round_id') from public.list_home_cubemeets() where id = pg_temp.meet()), '1 ' || pg_temp.round(1), 'Home asks him for his times of round 1');
select lives_ok($$select pg_temp.solve(1, 'f', 1)$$, 'he can enter them');
select is((select place from public.list_home_cubemeets() where id = pg_temp.meet()), 2::smallint, 'then Home asks no more');
select is(pg_temp.status(1), 'completed', 'round 1 is still finished');
select pg_temp.be('a');
select pg_temp.solve(2, 'c', 1);
select pg_temp.solve(2, 'd', 1);
select is(pg_temp.ended(), true, '3x3 has ended');
select public.remove_participant(pg_temp.meet(), pg_temp.id('f'));
select pg_temp.be('f');
select throws_ok($$select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[])$$, 'P0001', 'event_ended', 'an ended event with two rounds cannot be joined');
select public.register_for_cubemeet(pg_temp.meet(), '{}'::text[]);
select throws_ok($$select public.set_my_events(pg_temp.meet(), array['333'])$$, 'P0001', 'event_ended', 'nor picked later');

-- An event with one round
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1, '222'), 'ongoing');
select pg_temp.solve(1, 'c', 1, '222');
select is(pg_temp.ended('222'), true, '2x2 has ended');
select pg_temp.be('f');
select lives_ok($$select public.set_my_events(pg_temp.meet(), array['222'])$$, 'frank picks 2x2 late');
select is(pg_temp.ended('222'), false, 'that opens the event again');
select is(pg_temp.status(1, '222'), 'ongoing', 'and its round');
select pg_temp.solve(1, 'f', 1, '222');
select is(pg_temp.ended('222'), true, 'it ends with his time');
select throws_ok($$select public.set_my_events(pg_temp.meet(), '{}'::text[])$$, 'P0001', 'event_ended', 'an ended event cannot be dropped');
select pg_temp.be('a');
select public.remove_participant(pg_temp.meet(), pg_temp.id('f'));
select pg_temp.be('f');
select lives_ok($$select public.register_for_cubemeet(pg_temp.meet(), array['222']::text[])$$, 'joining the Cubemeet with an ended one-round event works too');
select is(pg_temp.status(1, '222'), 'ongoing', 'and its round is live');

-- Nobody is added or taken out by hand
select pg_temp.solve(1, 'f', 1, '222');
select pg_temp.be('a');
select throws_ok($$select public.add_round_entry(pg_temp.round(1, '222'), pg_temp.id('f'))$$, 'P0001', 'round_one_automatic', 'nobody is added to round 1 by hand');
select throws_ok($$select public.remove_round_entry(pg_temp.round(1, '222'), pg_temp.id('f'))$$, 'P0001', 'round_one_automatic', 'nor taken out of it');

-- A result that gives a latecomer a place: 4x4, best of 2, top 1 goes on. carol wins.
select public.add_cubemeet_events(pg_temp.meet(), array['444', '555']);
select public.add_round(pg_temp.meet(), '444', 'bo2');
select public.add_round(pg_temp.meet(), '444', 'bo1');
select public.set_round_qualification(pg_temp.round(1, '444'), 'top_n', 1);
select pg_temp.be('c');
select public.set_my_events(pg_temp.meet(), array['333', '222', '444']);
select pg_temp.be('d');
select public.set_my_events(pg_temp.meet(), array['333', '444']);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1, '444'), 'ongoing');
select pg_temp.time_(1, 'c', 1, 1000), pg_temp.time_(1, 'c', 2, 1000);
select pg_temp.time_(1, 'd', 1, 1100), pg_temp.time_(1, 'd', 2, 1100);
select public.start_next_round(pg_temp.round(1, '444'), array[pg_temp.id('c')]);
select pg_temp.be('e');
select public.set_my_events(pg_temp.meet(), array['333', '444']);
select pg_temp.time_(1, 'e', 1, 900);
select is(pg_temp.changes(), null, 'the first of two solves decides nothing');
select pg_temp.time_(1, 'e', 2, 900);
select is(pg_temp.changes(), 'in Erin, out Carol', 'with all solves in, erin would take the place of carol');
select pg_temp.be('a');
select public.confirm_advancement(pg_temp.round(1, '444'), array[pg_temp.id('e')]);
select is(pg_temp.changes(), null, 'swapping settles it');
select is((select string_agg(p.display_name, ',') from public.cubemeet_round_entries n join public.profiles p on p.id = n.profile_id where n.round_id = pg_temp.round(2, '444')), 'Erin', 'erin is in round 2');

-- Out of the event and back: a fresh start, also when they were in round 2
select public.keep_advancement(pg_temp.round(1, '444'));
select public.remove_participant_event(pg_temp.meet(), pg_temp.id('e'), '444');
select is((select count(*) from public.cubemeet_round_entries where profile_id = pg_temp.id('e') and event_code = '444'), 0::bigint, 'out of 4x4 is out of all its rounds');
select pg_temp.be('e');
select public.set_my_events(pg_temp.meet(), array['333', '444']);
select is((select string_agg(r.round_number::text, ',') from public.cubemeet_round_entries n join public.cubemeet_rounds r on r.id = n.round_id where n.profile_id = pg_temp.id('e') and n.event_code = '444'), '1', 'back in the event is back in round 1 only');
select is((select count(*) from public.cubemeet_round_overrides where round_id = pg_temp.round(1, '444') and profile_id = pg_temp.id('e')), 0::bigint, 'no choice from before is left');
select pg_temp.time_(1, 'e', 1, 900), pg_temp.time_(1, 'e', 2, 900);
select is(pg_temp.changes(), 'in Erin', 'a good result counts again');

-- Everyone with a result goes on: 5x5
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '555', 'bo2');
select public.add_round(pg_temp.meet(), '555', 'bo1');
select pg_temp.be('c');
select public.set_my_events(pg_temp.meet(), array['333', '222', '444', '555']);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1, '555'), 'ongoing');
select pg_temp.time_(1, 'c', 1, 1000, '555'), pg_temp.time_(1, 'c', 2, 1000, '555');
select public.start_next_round(pg_temp.round(1, '555'), array[pg_temp.id('c')]);
select pg_temp.be('d');
select public.set_my_events(pg_temp.meet(), array['333', '444', '555']);
select pg_temp.time_(1, 'd', 1, 2000, '555');
select is(pg_temp.changes('555'), null, 'one solve is not enough here either');
select pg_temp.time_(1, 'd', 2, 2000, '555');
select is(pg_temp.changes('555'), 'in Dave', 'dave could be added, and nobody goes out');

-- The end of the event ends the asking
select pg_temp.be('e');
select public.set_my_events(pg_temp.meet(), array['333', '444', '555']);
select is((select my_round ->> 'event' from public.list_home_cubemeets() where id = pg_temp.meet() and place = 1), '555', 'erin has 5x5 to solve');
select pg_temp.time_(2, 'c', 1, 900, '555');
select is(pg_temp.ended('555'), true, 'the final ends 5x5');
select is((select place from public.list_home_cubemeets() where id = pg_temp.meet()), 2::smallint, 'erin is not asked any more');

select * from finish();
rollback;
