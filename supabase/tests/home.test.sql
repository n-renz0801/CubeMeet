begin;

select plan(47);

-- D10: what Home reads. alice runs everything, bob is the one who looks, carol is bob's friend,
-- dave is someone else.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_hm', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_hm', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_hm', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_hm', 'Dave', 'test');
insert into public.friendships (requester_id, addressee_id, status, accepted_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'accepted', now());

create function pg_temp.id(person text) returns uuid language sql immutable as $$
  select (repeat(person, 8) || '-' || repeat(person, 4) || '-' || repeat(person, 4) || '-'
    || repeat(person, 4) || '-' || repeat(person, 12))::uuid
$$;
create function pg_temp.be(person text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(person), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.meet(called text) returns uuid language sql as $$
  select id from public.cubemeets where name = called
$$;
create function pg_temp.round(called text, number integer, event text default '333') returns uuid
language sql as $$
  select id from public.cubemeet_rounds
  where cubemeet_id = pg_temp.meet(called) and event_code = event and round_number = number
$$;
-- One with 3x3 in two rounds, best of 2, on that day.
create function pg_temp.make(called text, day date) returns void language plpgsql as $$
declare
  v_id uuid;
begin
  v_id := public.save_cubemeet(null, true, 0::smallint, called, null, 'none', null, null, null, null,
    null, day, null, null, null, 'UTC', null);
  perform public.add_cubemeet_events(v_id, array['333']);
  perform public.add_round(v_id, '333', 'bo2');
  perform public.add_round(v_id, '333', 'bo2');
end;
$$;
create function pg_temp.solve(called text, number integer, person text, attempt integer, cs integer)
returns void language sql as $$
  select public.save_solve(pg_temp.round(called, number), pg_temp.id(person), attempt, 'time', cs)
$$;
create function pg_temp.home() returns text language sql as $$
  select string_agg(place || ':' || name, ' ' order by ordinality)
  from public.list_home_cubemeets() with ordinality
$$;
grant execute on all functions in schema pg_temp to authenticated;

-- Who may call them
select is(has_function_privilege('anon', 'public.list_home_cubemeets(integer, integer)', 'execute'),
  false, 'anon cannot execute list_home_cubemeets');
select is(has_function_privilege('anon', 'public.list_home_waiting()', 'execute'),
  false, 'anon cannot execute list_home_waiting');
select is(has_function_privilege('anon', 'public.list_cubed_with(integer)', 'execute'),
  false, 'anon cannot execute list_cubed_with');
select is(has_function_privilege('authenticated', 'public.list_home_cubemeets(integer, integer)', 'execute'),
  true, 'authenticated can execute list_home_cubemeets');
select is(has_function_privilege('authenticated', 'public.list_home_waiting()', 'execute'),
  true, 'authenticated can execute list_home_waiting');
select is(has_function_privilege('authenticated', 'public.list_cubed_with(integer)', 'execute'),
  true, 'authenticated can execute list_cubed_with');

set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.home(), null, 'nothing planned');
select is((select count(*)::int from public.list_cubed_with()), 0, 'nobody yet');

-- The next ones
select pg_temp.be('a');
select pg_temp.make('Later', current_date + 20);
select pg_temp.make('Soon', current_date + 5);
select pg_temp.make('No date', null);
select pg_temp.make('Missed', current_date - 5);
select public.save_cubemeet(null, false, 0::smallint, 'Draft', null, 'none', null, null, null, null,
  null, current_date + 1, null, null, null, 'UTC', null);
select is(pg_temp.home(), '7:Soon', 'the next one to join, never a draft or one whose day is over');
select pg_temp.be('b');
select is(pg_temp.home(), '7:Soon', 'the same for someone else');
select public.register_for_cubemeet(pg_temp.meet('Later'), '{}'::text[]);
select is(pg_temp.home(), '6:Later 7:Soon', 'the one you are in comes first, also when it is later');
reset role;
update public.cubemeets set registration_capacity = 1 where name = 'Soon';
insert into public.cubemeet_participants (cubemeet_id, profile_id) values
  (pg_temp.meet('Soon'), pg_temp.id('d'));
set local role authenticated;
select is(pg_temp.home(), '6:Later 7:No date', 'a full one is not one to join, and one without a date is last');
reset role;
update public.cubemeets set registration_capacity = null where name = 'Soon';
set local role authenticated;

-- Live ones
select pg_temp.be('a');
select pg_temp.make('Live early', current_date - 1);
select pg_temp.make('Live friends', current_date);
select public.start_cubemeet(pg_temp.meet('Live early'));
select public.start_cubemeet(pg_temp.meet('Live friends'));
select pg_temp.be('b');
select is(pg_temp.home(), '3:Live early 3:Live friends 6:Later 7:Soon', 'the one that started first is on top');
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet('Live friends'), array['333']);
select pg_temp.be('d');
select public.register_for_cubemeet(pg_temp.meet('Live friends'), array['333']);
select pg_temp.be('b');
select is(pg_temp.home(), '3:Live friends 3:Live early 6:Later 7:Soon', 'one with friends in it comes first');
select results_eq(
  $$select friend_count, going_count, is_registered, is_organizer, joining, my_round, live_rounds
    from public.list_home_cubemeets() where name = 'Live friends'$$,
  $$values (1, 2, false, false, 'open', null::jsonb, '[]'::jsonb)$$, 'what its card shows');
select is(
  (select string_agg((f ->> 'name') || ':' || (f ->> 'friend'), ' ' order by o)
   from public.list_home_cubemeets() h
   cross join lateral jsonb_array_elements(h.faces) with ordinality x(f, o)
   where h.name = 'Live friends'),
  'Carol:true Dave:false', 'faces, friends first');
select is(
  (select jsonb_array_length(faces) from public.list_home_cubemeets(p_faces => 1) where name = 'Live friends'),
  1, 'as many faces as asked for');
select is((select count(*)::int from public.list_home_cubemeets(p_live => 1)), 3,
  'as many live ones as asked for, and the next ones');
reset role;
update public.cubemeets set registration_override = 'closed' where name = 'Live friends';
set local role authenticated;
select is(pg_temp.home(), '3:Live early 4:Live friends 6:Later 7:Soon', 'closed to new people comes after the open one');
reset role;
update public.cubemeets set registration_override = null where name = 'Live friends';
set local role authenticated;

-- In a live one, before, during and after your solves
select public.register_for_cubemeet(pg_temp.meet('Live friends'), array['333']);
select is(pg_temp.home(), '2:Live friends 3:Live early 6:Later 7:Soon', 'in it, no round is open');
select is((select my_round from public.list_home_cubemeets() where name = 'Live friends'), null, 'no round yet');
select is((select jsonb_array_length(faces) from public.list_home_cubemeets() where name = 'Live friends'), 2,
  'your own face is not in the list');
select pg_temp.be('a');
select public.set_round_status(pg_temp.round('Live friends', 1), 'ongoing');
select pg_temp.be('b');
select is(pg_temp.home(), '1:Live friends 3:Live early 6:Later 7:Soon', 'a round waits for your solves');
select is((select live_rounds from public.list_home_cubemeets() where name = 'Live friends'),
  '[{"event": "333", "round": 1, "rounds": 2}]'::jsonb, 'the live round');
select pg_temp.solve('Live friends', 1, 'b', 1, 1000);
select is((select my_round from public.list_home_cubemeets() where name = 'Live friends'),
  jsonb_build_object('round_id', pg_temp.round('Live friends', 1), 'event', '333', 'round', 1,
    'rounds', 2, 'solves', 1, 'required', 2), 'one of two solves in');
select pg_temp.solve('Live friends', 1, 'b', 2, 1100);
select is(pg_temp.home(), '2:Live friends 3:Live early 6:Later 7:Soon', 'all your solves are in');
select is((select my_round ->> 'solves' from public.list_home_cubemeets() where name = 'Live friends'), '2',
  'and the round still shows');

-- Two you are in: the one that waits comes first
select public.register_for_cubemeet(pg_temp.meet('Live early'), array['333']);
select is(pg_temp.home(), '2:Live early 2:Live friends 6:Later 7:Soon', 'in both, none waits');
select pg_temp.be('a');
select public.set_round_status(pg_temp.round('Live early', 1), 'ongoing');
select pg_temp.be('b');
select is(pg_temp.home(), '1:Live early 2:Live friends 6:Later 7:Soon', 'the other one takes over');

-- Waiting for the one who runs it
select pg_temp.be('a');
select is((select count(*)::int from public.list_home_waiting()), 0, 'nothing waits while a round is live');
select pg_temp.solve('Live friends', 1, p, n, 900 + 10 * n) from unnest(array['c', 'd']) p, generate_series(1, 2) n;
select results_eq(
  $$select cubemeet_name, round_id, event_code, next_round, rounds, finished_count
    from public.list_home_waiting()$$,
  $$select 'Live friends', pg_temp.round('Live friends', 1), '333', 2::smallint, 2, 3$$,
  'the finished round waits for the Final');
select pg_temp.be('b');
select is((select count(*)::int from public.list_home_waiting()), 0, 'not for someone who does not run it');
select is((select my_round ->> 'round' from public.list_home_cubemeets() where name = 'Live friends'), '1',
  'your finished round still shows');
select pg_temp.be('a');
select public.start_next_round(pg_temp.round('Live friends', 1),
  array[pg_temp.id('b'), pg_temp.id('c'), pg_temp.id('d')]);
select is((select count(*)::int from public.list_home_waiting()), 0, 'gone once the Final is live');
select pg_temp.be('b');
select is((select my_round ->> 'round' from public.list_home_cubemeets() where name = 'Live friends'), '2',
  'the Final waits for you');

-- Finished
select pg_temp.be('a');
select pg_temp.solve('Live friends', 2, 'c', n, 900) from generate_series(1, 2) n;
select pg_temp.solve('Live friends', 2, 'b', n, 950) from generate_series(1, 2) n;
select pg_temp.solve('Live friends', 2, 'd', n, 990) from generate_series(1, 2) n;
select is((select finished_at from public.cubemeets where name = 'Live friends'), null, 'not finished yet');
select public.conclude_cubemeet(pg_temp.meet('Live friends'));
select is((select finished_at from public.cubemeets where name = 'Live friends'), now(), 'the moment it was finished');
select pg_temp.be('b');
select is(pg_temp.home(), '1:Live early 5:Live friends 6:Later 7:Soon', 'one that just ended comes before the next ones');
select is((select my_place from public.list_home_cubemeets() where name = 'Live friends'),
  '{"event": "333", "place": 2}'::jsonb, 'you came 2nd');
select pg_temp.be('a');
select is(pg_temp.home(), '3:Live early 7:Soon', 'not for someone who was not in it');
reset role;
update public.cubemeets set description = 'x' where name = 'Live friends';
select is((select finished_at from public.cubemeets where name = 'Live friends'), now(), 'a later change keeps the moment');
update public.cubemeets set finished_at = now() - interval '4 days' where name = 'Live friends';
set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.home(), '1:Live early 6:Later 7:Soon', 'gone after three days');

-- People you have cubed with
select results_eq($$select display_name from public.list_cubed_with()$$,
  $$values ('Carol'), ('Dave')$$, 'the people of a finished one, by name');
select is((select count(*)::int from public.list_cubed_with(1)), 1, 'as many as asked for');
select pg_temp.be('d');
select results_eq($$select display_name from public.list_cubed_with()$$,
  $$values ('Bob'), ('Carol')$$, 'nobody from one that has not started');
reset role;
update public.profiles set deleted_at = now(), username = null, display_name = 'Deleted User'
  where id = pg_temp.id('c');
set local role authenticated;
select results_eq($$select display_name from public.list_cubed_with()$$, $$values ('Bob')$$,
  'no deleted accounts');
select pg_temp.be('b');
select is((select finished_at is null from public.cubemeets where name = 'Live early'), true,
  'a live one has no finish');

select * from finish();
rollback;
