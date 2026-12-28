begin;

select plan(30);

-- alice created the Cubemeet, bob organizes it, carol, dave and erin take part, frank is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ef', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ef', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ef', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_ef', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_ef', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_ef', 'Frank', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'ef Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select public.appoint_organizer(pg_temp.meet(), pg_temp.id('b'));

-- 3x3 has two rounds, 2x2 has one.
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '222', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select is(has_function_privilege('authenticated', 'public.cubemeet_finish_event(uuid, text)', 'execute'), false, 'the app cannot call cubemeet_finish_event');
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.be('c');
select pg_temp.solve(1, 'c', 1);
select pg_temp.solve(1, 'd', 1);
select is(pg_temp.status(1), 'completed', 'round 1 is finished');
select is(pg_temp.ended(), false, 'the event goes on: it has a round 2');
select pg_temp.be('a');
select public.confirm_advancement(pg_temp.round(1), array[pg_temp.id('c'), pg_temp.id('d')]);
select public.set_round_status(pg_temp.round(2), 'ongoing');
select pg_temp.be('c');
select pg_temp.solve(2, 'c', 1);
select is(pg_temp.ended(), false, 'one time is missing in the last round');
select pg_temp.solve(2, 'd', 1);
select is(pg_temp.ended(), true, 'the last time of the last round ends the event');
select is(pg_temp.ended('222'), false, 'other events go on');
reset role;
select is((select count(*) from public.notifications where user_id = pg_temp.id('d') and cubemeet_id = pg_temp.meet() and type = 'event_ended'), 1::bigint, 'dave is told');
select is((select count(*) from public.notifications where user_id = pg_temp.id('c') and cubemeet_id = pg_temp.meet() and type = 'event_ended'), 0::bigint, 'carol, who entered the last time, is not told');
set local role authenticated;

-- A deleted time
select public.delete_solve(pg_temp.round(2), pg_temp.id('c'), 1);
select is(pg_temp.ended(), false, 'a time deleted in the last round opens the event again');
select is(pg_temp.status(2), 'ongoing', 'and its round is live');
select pg_temp.be('d');
select pg_temp.solve(2, 'c', 1);
select is(pg_temp.ended(), true, 'entering it again ends the event');
select pg_temp.be('a');
select public.delete_solve(pg_temp.round(1), pg_temp.id('c'), 1);
select is(pg_temp.ended(), true, 'a time deleted in an earlier round leaves it ended');
reset role;
select is((select count(*) from public.notifications where user_id = pg_temp.id('d') and cubemeet_id = pg_temp.meet() and type = 'event_ended'), 1::bigint, 'nobody is told twice');
select is((select count(*) from public.notifications where user_id = pg_temp.id('c') and cubemeet_id = pg_temp.meet() and type = 'event_ended'), 1::bigint, 'carol is told the first time she did not end it');
select is((select count(*) from public.notifications where cubemeet_id = pg_temp.meet() and type = 'event_reopened'), 0::bigint, 'opening by itself notifies nobody');

-- Adding a round (later than the messages above)
update public.notifications set created_at = created_at - interval '1 hour';
set local role authenticated;
select lives_ok($$select public.add_round(pg_temp.meet(), '333', 'bo1')$$, 'a round can be added to an ended event');
select is(pg_temp.ended(), false, 'that opens it again');
select is(pg_temp.status(2), 'completed', 'the rounds before it stay finished');
select public.confirm_advancement(pg_temp.round(2), array[pg_temp.id('d')]);
select public.set_round_status(pg_temp.round(3), 'ongoing');
select pg_temp.solve(3, 'd', 1);
select is(pg_temp.ended(), true, 'the new last round ends it');
reset role;
select is((select count(*) from public.notifications where user_id = pg_temp.id('d') and cubemeet_id = pg_temp.meet() and type = 'event_ended'), 2::bigint, 'a new last round leads to a new message');
set local role authenticated;

-- By hand, as the older screens do
select throws_ok($$select public.end_event(pg_temp.meet(), '333')$$, 'P0001', 'already_ended', 'it is ended already');
select lives_ok($$select public.reopen_event(pg_temp.meet(), '333')$$, 'an organizer reopens it');
select lives_ok($$select public.end_event(pg_temp.meet(), '333')$$, 'and ends it');
select public.reopen_event(pg_temp.meet(), '333');
select public.set_round_status(pg_temp.round(3), 'ongoing');
select is(pg_temp.ended(), false, 'a round reopened by hand keeps the event open');
select public.set_round_status(pg_temp.round(3), 'completed');
select is(pg_temp.ended(), true, 'completing the last round by hand ends the event');

-- Removing the last round
select public.reopen_event(pg_temp.meet(), '333');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select is(pg_temp.ended(), false, 'a fourth round is waiting');
select public.remove_round(pg_temp.round(4));
select is(pg_temp.ended(), true, 'removing it ends the event: the round before it is finished');

-- An event with one round, ended by someone who leaves
select public.set_round_status(pg_temp.round(1, '222'), 'ongoing');
select pg_temp.be('c');
select pg_temp.solve(1, 'c', 1, '222');
select pg_temp.be('d');
select public.withdraw_from_cubemeet(pg_temp.meet());
select is(pg_temp.ended('222'), true, 'the last person who was not done leaves: the event ends');
select pg_temp.be('a');
select public.remove_cubemeet_event(pg_temp.meet(), '222');
select lives_ok($$select public.conclude_cubemeet(pg_temp.meet())$$, 'the Cubemeet can be concluded');
select is(pg_temp.ended(), true, 'its events stay ended');

select * from finish();
rollback;
