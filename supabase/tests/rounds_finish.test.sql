begin;

select plan(32);

-- alice created the Cubemeet, bob organizes it, carol, dave and erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rf', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_rf', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_rf', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_rf', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_rf', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_rf', 'Frank', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'rf Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select public.appoint_organizer(pg_temp.meet(), pg_temp.id('b'));

-- Round 1 (Best of 2) with carol and dave, and a round 2 after it.
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo2');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select is(has_function_privilege('authenticated', 'public.cubemeet_round_done(uuid)', 'execute'), false, 'the app cannot call cubemeet_round_done');
select is(has_function_privilege('authenticated', 'public.cubemeet_finish_round(uuid)', 'execute'), false, 'the app cannot call cubemeet_finish_round');
select is(has_function_privilege('authenticated', 'public.cubemeet_revive_round(uuid)', 'execute'), false, 'the app cannot call cubemeet_revive_round');

-- It finishes with its last time
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.be('c');
select pg_temp.solve(1, 'c', 1);
select pg_temp.solve(1, 'c', 2);
select pg_temp.solve(1, 'd', 1);
select is(pg_temp.status(1), 'ongoing', 'one attempt is missing: still live');
select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 2, 'dnf');
select is(pg_temp.status(1), 'completed', 'the last time finishes the round, a DNF counts and a participant may enter it');
select is(pg_temp.status(2), 'upcoming', 'the next round does not start by itself');

-- Deleting and resetting
select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 1);
select is(pg_temp.status(1), 'ongoing', 'a deleted time makes it live again');
select pg_temp.solve(1, 'c', 1);
select is(pg_temp.status(1), 'completed', 'and entering it again finishes it');
select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 900);
select is(pg_temp.status(1), 'completed', 'a corrected time leaves it finished');
select pg_temp.be('a');
select public.reset_person_solves(pg_temp.round(1), pg_temp.id('d'));
select is(pg_temp.status(1), 'ongoing', 'resetting a person makes it live again');
select pg_temp.solve(1, 'd', 1);
select public.save_solve(pg_temp.round(1), pg_temp.id('d'), 2, 'dns');
select is(pg_temp.status(1), 'completed', 'a DNS counts as an attempt');
select public.reset_round_solves(pg_temp.round(1));
select is(pg_temp.status(1), 'ongoing', 'resetting the round makes it live again');

-- By hand, as the older screens do
select pg_temp.solve(1, 'c', 1);
select lives_ok($$select public.set_round_status(pg_temp.round(1), 'completed')$$, 'an organizer completes it with times missing');
select pg_temp.solve(1, 'c', 2);
select is(pg_temp.status(1), 'completed', 'a missing time entered afterwards leaves it finished');
select lives_ok($$select public.set_round_status(pg_temp.round(1), 'ongoing')$$, 'an organizer reopens it');
select pg_temp.solve(1, 'd', 1);
select pg_temp.solve(1, 'd', 2);
select is(pg_temp.status(1), 'completed', 'a reopened round finishes with its last time too');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select is(pg_temp.status(1), 'ongoing', 'reopening a round where everyone is done keeps it live');
select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 800);
select is(pg_temp.status(1), 'ongoing', 'correcting a time there does not close it again');

-- People who leave
select public.reset_person_solves(pg_temp.round(1), pg_temp.id('d'));
select pg_temp.be('d');
select public.withdraw_from_cubemeet(pg_temp.meet());
select is(pg_temp.status(1), 'completed', 'it finishes when the only person who was not done leaves');
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'completed');
select public.remove_participant_event(pg_temp.meet(), pg_temp.id('c'), '333');
select is(pg_temp.status(1), 'completed', 'the times that go with a removed person do not open it');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select public.remove_participant_event(pg_temp.meet(), pg_temp.id('d'), '333');
select is(pg_temp.status(1), 'ongoing', 'a round with nobody in it does not finish by itself');

-- A shorter format
select pg_temp.be('c');
select public.set_my_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select pg_temp.solve(1, 'c', 1);
select public.change_round_format(pg_temp.round(1), 'bo1');
select is(pg_temp.status(1), 'completed', 'fewer attempts can finish it');
select public.change_round_format(pg_temp.round(1), 'bo2');
select is(pg_temp.status(1), 'completed', 'more attempts leave it finished, with a blank average');
select pg_temp.solve(1, 'c', 2);
select public.change_round_format(pg_temp.round(1), 'bo1');
select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 2);
select is(pg_temp.status(1), 'completed', 'deleting an attempt that no longer counts does not open it');

-- Once the next round has started
select pg_temp.be('d');
select public.set_my_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select public.set_round_status(pg_temp.round(1), 'completed');
select public.confirm_advancement(pg_temp.round(1), array[pg_temp.id('c')]);
select public.set_round_status(pg_temp.round(2), 'ongoing');
select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 1);
select is(pg_temp.status(1), 'completed', 'a deleted time leaves it finished when the next round has started');
select is((select count(*) from public.list_round_results(pg_temp.round(1)) where single_cs is not null), 0::bigint, 'the result is blank');
select public.reset_round_solves(pg_temp.round(1));
select is(pg_temp.status(1), 'completed', 'so does a reset');

-- Swapping someone in a live round that is not the last one
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.confirm_advancement(pg_temp.round(1), array[pg_temp.id('d')]);
select is(pg_temp.status(2), 'ongoing', 'swapping its only person does not finish the next round');
select pg_temp.solve(2, 'd', 1);
select is(pg_temp.status(2), 'completed', 'the new person finishes it');

-- Nothing of this notifies anyone, and deleting still works
reset role;
select is((select count(*) from public.notifications where cubemeet_id = pg_temp.meet() and type in ('event_ended', 'event_reopened')), 0::bigint, 'no message is sent');
set local role authenticated;
select lives_ok($$select public.remove_cubemeet_event(pg_temp.meet(), '333')$$, 'an event with a finished round can be removed');
select lives_ok($$select public.delete_cubemeet(pg_temp.meet())$$, 'the Cubemeet can be deleted');

select * from finish();
rollback;
