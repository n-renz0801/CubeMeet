begin;

select plan(21);

-- D7: a result that changes after the next round started. alice organizes, bob to erin take part.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ac', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ac', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ac', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_ac', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_ac', 'Erin', 'test');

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
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'ac Meet', null, 'none',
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
select public.add_round(pg_temp.meet(), '333', 'bo2');
select public.set_round_qualification(pg_temp.round(1), 'top_n', 2);
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.time_(1, 'a', 1, 800);
select pg_temp.time_(1, 'b', 1, 900);
select pg_temp.time_(1, 'c', 1, 1000);
select pg_temp.time_(1, 'd', 1, 1100);
select pg_temp.time_(1, 'e', 1, 1200);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'nothing before the next round starts');
select throws_ok($$select public.keep_advancement(pg_temp.round(1))$$, 'P0001', 'not_confirmed', 'nothing to keep yet');
select public.start_next_round(pg_temp.round(1), pg_temp.ids('ab'));
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'the list fits');
select pg_temp.time_(2, 'b', 1, 900);
select pg_temp.time_(1, 'c', 1, 850);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), 'in:c:0 out:b:1', 'carol got a place, bob would lose one time');
select pg_temp.time_(1, 'c', 1, 1000);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'corrected back: nothing to decide');
select pg_temp.time_(1, 'c', 1, 850);
select pg_temp.be('b');
select throws_ok($$select public.keep_advancement(pg_temp.round(1))$$, 'P0001', 'cubemeet_not_found', 'a participant cannot keep');
select pg_temp.be('a');
select lives_ok($$select public.keep_advancement(pg_temp.round(1))$$, 'alice keeps bob');
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'the question is gone');
select is(pg_temp.who(2), 'ab', 'the list is the same');
select pg_temp.time_(1, 'b', 1, 840);
select pg_temp.time_(1, 'c', 1, 1000);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'bob is back by the rule');
select pg_temp.time_(1, 'd', 1, 700);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), 'in:d:0 out:b:1', 'dave takes a place');
select lives_ok($$select public.confirm_advancement(pg_temp.round(1), pg_temp.ids('ad'))$$, 'swap');
select is(pg_temp.who(2), 'ad', 'dave is in for bob');
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'the list fits again');
select pg_temp.time_(1, 'e', 1, 800);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), 'in:e:0', 'a tie adds a place, nobody goes out');
select pg_temp.time_(1, 'e', 1, 1200);
select public.confirm_advancement(pg_temp.round(1), pg_temp.ids('dc'));
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'carol by hand instead of alice is no change');
select pg_temp.time_(1, 'e', 1, 750);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), 'in:e:0 out:c:0', 'erin takes the place carol has');
select public.save_solve(pg_temp.round(1), pg_temp.id('e'), 1, 'dnf', null);
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'a DNF never gets a place');
select is(has_function_privilege('anon', 'public.list_advancement_changes(uuid)', 'execute'), false, 'visitors see nothing');
select is(has_function_privilege('anon', 'public.keep_advancement(uuid)', 'execute'), false, 'and change nothing');
select public.undo_round_start(pg_temp.round(2));
select is((select string_agg(change || ':' || left(profile_id::text, 1) || ':' || next_solves, ' ' order by change, profile_id) from public.list_advancement_changes(pg_temp.round(1))), null, 'after an undo the list is made again');

select * from finish();
rollback;
