begin;

select plan(29);

-- What organizers can still change in an ended event. alice organizes, bob, carol and dave take part.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ce', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ce', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ce', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_ce', 'Dave', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'ce Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333', '222']);
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet(), array['333', '222']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.add_round(pg_temp.meet(), '333', 'bo2');
select public.add_round_scrambles(pg_temp.round(2), array['R U F', 'R U B', 'R U L', 'R U D']);
select public.add_round(pg_temp.meet(), '222', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.time_(1, 'b', 1, 900);
select pg_temp.time_(1, 'c', 1, 1000);
select pg_temp.time_(1, 'd', 1, 1100);
select public.confirm_advancement(pg_temp.round(1), pg_temp.ids('bc'));
select public.set_round_status(pg_temp.round(2), 'ongoing');
select pg_temp.time_(2, 'b', 1, 900);
select pg_temp.time_(2, 'b', 2, 900);
select pg_temp.time_(2, 'c', 1, 1000);
select public.set_round_status(pg_temp.round(2), 'completed');
select is(pg_temp.ended(), true, 'the event has ended');
select lives_ok($$select public.change_round_format(pg_temp.round(2), 'bo3')$$, 'another format');
select is(pg_temp.ended(), true, 'it stays ended');
select lives_ok($$select public.set_round_qualification(pg_temp.round(1), 'top_n', 2)$$, 'who advances');
select lives_ok($$select public.give_redo_scramble(pg_temp.round(2), pg_temp.id('c'), 2)$$, 'a redo');
select lives_ok($$select public.add_round_scrambles(pg_temp.round(2), array['R U F2'])$$, 'more scrambles');
select lives_ok($$select public.replace_round_scramble(pg_temp.round(2), 3)$$, 'another scramble');
select lives_ok($$select public.remove_round_entry(pg_temp.round(2), pg_temp.id('c'))$$, 'someone out');
select is(pg_temp.who(2), 'b', 'carol is out');
select is(pg_temp.ended(), true, 'still ended');
select throws_ok($$select public.set_round_status(pg_temp.round(2), 'ongoing')$$, 'P0001', 'event_ended', 'reopening a round by hand still needs the event reopened');
select lives_ok($$select public.confirm_advancement(pg_temp.round(1), pg_temp.ids('bd'))$$, 'another list');
select is(pg_temp.who(2), 'bd', 'dave is in');
select is(pg_temp.status(2), 'ongoing', 'the last round is live for him');
select is(pg_temp.ended(), false, 'and so is the event');
select public.set_round_status(pg_temp.round(2), 'completed');
select lives_ok($$select public.add_round_entry(pg_temp.round(2), pg_temp.id('c'))$$, 'someone in by hand');
select is(pg_temp.ended(), false, 'opens the event too');
select public.set_round_status(pg_temp.round(2), 'completed');
select lives_ok($$select public.remove_round(pg_temp.round(2))$$, 'the last round goes');
select is(pg_temp.ended(), true, 'round 1 was finished: the event stays ended');
select lives_ok($$select public.remove_round(pg_temp.round(1))$$, 'and the only one');
select is(pg_temp.ended(), false, 'an event without rounds has not ended');
select public.set_round_status(pg_temp.round(1, '222'), 'ongoing');
select pg_temp.time_(1, 'b', 1, 900, '222');
select public.set_round_status(pg_temp.round(1, '222'), 'completed');
select pg_temp.be('b');
select throws_ok($$select public.change_round_format(pg_temp.round(1, '222'), 'bo2')$$, 'P0001', 'cubemeet_not_found', 'a participant cannot change the format');
select throws_ok($$select public.remove_round(pg_temp.round(1, '222'))$$, 'P0001', 'cubemeet_not_found', 'a participant cannot change the round');
select throws_ok($$select public.remove_round_entry(pg_temp.round(1, '222'), pg_temp.id('c'))$$, 'P0001', 'cubemeet_not_found', 'a participant cannot change the people');
select throws_ok($$select public.add_round_scrambles(pg_temp.round(1, '222'), array['R U F R'])$$, 'P0001', 'cubemeet_not_found', 'a participant cannot change the scrambles');
select pg_temp.be('a');
select public.conclude_cubemeet(pg_temp.meet());
select throws_ok($$select public.change_round_format(pg_temp.round(1, '222'), 'bo2')$$, 'P0001', 'invalid_status', 'a finished Cubemeet locks the format');
select throws_ok($$select public.remove_round(pg_temp.round(1, '222'))$$, 'P0001', 'invalid_status', 'a finished Cubemeet locks the round');
select throws_ok($$select public.remove_round_entry(pg_temp.round(1, '222'), pg_temp.id('c'))$$, 'P0001', 'invalid_status', 'a finished Cubemeet locks the people');
select throws_ok($$select public.add_round_scrambles(pg_temp.round(1, '222'), array['R U F R'])$$, 'P0001', 'invalid_status', 'a finished Cubemeet locks the scrambles');

select * from finish();
rollback;
