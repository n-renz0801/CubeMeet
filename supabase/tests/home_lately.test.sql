begin;

select plan(27);

-- D10, Lately. alice runs everything and owns the club, bob is the one who looks, carol is bob's
-- friend, dave is someone else.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_hl', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_hl', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_hl', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_hl', 'Dave', 'test');
insert into public.friendships (requester_id, addressee_id, status, accepted_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'accepted', now());
insert into public.friendships (requester_id, addressee_id, status) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pending');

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
create function pg_temp.round(called text, event text) returns uuid language sql as $$
  select id from public.cubemeet_rounds
  where cubemeet_id = pg_temp.meet(called) and event_code = event and round_number = 1
$$;
-- One with a mean of 3 in 2x2 and 3x3, those people in both events.
create function pg_temp.make(called text, club boolean, day date) returns void language plpgsql as $$
declare
  v_id uuid;
begin
  perform pg_temp.be('a');
  v_id := public.save_cubemeet(null, true, 0::smallint, called, null, 'none', null, null, null, null,
    null, day, null, null, null, 'UTC',
    case when club then current_setting('test.club')::uuid end);
  perform public.add_cubemeet_events(v_id, array['222', '333']);
  perform public.add_round(v_id, '222', 'mo3');
  perform public.add_round(v_id, '333', 'mo3');
end;
$$;
create function pg_temp.join(called text, people text) returns void language plpgsql as $$
declare
  v_person text;
begin
  foreach v_person in array regexp_split_to_array(people, '') loop
    perform pg_temp.be(v_person);
    perform public.register_for_cubemeet(pg_temp.meet(called), array['222', '333']);
  end loop;
  perform pg_temp.be('a');
end;
$$;
create function pg_temp.start(called text) returns void language plpgsql as $$
begin
  perform pg_temp.be('a');
  perform public.start_cubemeet(pg_temp.meet(called));
  perform public.set_round_status(pg_temp.round(called, '222'), 'ongoing');
  perform public.set_round_status(pg_temp.round(called, '333'), 'ongoing');
end;
$$;
-- Three times: cs, cs + 10 and cs + 20.
create function pg_temp.solve(called text, event text, person text, cs integer) returns void
language sql as $$
  select public.save_solve(pg_temp.round(called, event), pg_temp.id(person), n, 'time', cs + 10 * (n - 1))
  from generate_series(1, 3) n
$$;
create function pg_temp.lately() returns text language sql as $$
  select string_agg(
    kind || ':' || cubemeet_name || coalesce(':' || event_code, '') || coalesce(':' || record_type, '')
      || coalesce(':' || value_cs, '') || ':'
      || (select string_agg(coalesce(p ->> 'place', '') || (p ->> 'name'), ',' order by o)
          from jsonb_array_elements(people) with ordinality x(p, o)),
    ' ' order by ordinality)
  from public.list_home_lately() with ordinality
$$;
grant execute on all functions in schema pg_temp to authenticated;

select is(has_function_privilege('anon', 'public.list_home_lately(integer)', 'execute'), false,
  'anon cannot execute list_home_lately');
select is(has_function_privilege('authenticated', 'public.list_home_lately(integer)', 'execute'), true,
  'authenticated can execute list_home_lately');

set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.lately(), null, 'nothing yet');
select pg_temp.be('a');
select set_config('test.club', public.create_community('Club hl', null, 'open')::text, true);

-- The first Cubemeet of the club: a podium, and no records because nothing was there before
select pg_temp.make('First', true, current_date - 3);
select pg_temp.join('First', 'bcd');
select pg_temp.start('First');
select pg_temp.solve('First', '222', 'c', 300);
select pg_temp.solve('First', '222', 'd', 400);
select pg_temp.solve('First', '333', 'd', 1000);
select pg_temp.solve('First', '333', 'b', 1100);
select pg_temp.solve('First', '333', 'c', 1200);
select public.save_solve(pg_temp.round('First', '222'), pg_temp.id('b'), n, 'dnf', null)
  from generate_series(1, 3) n;
select pg_temp.be('b');
select is(pg_temp.lately(), null, 'nothing while it is live');
select pg_temp.be('a');
select public.conclude_cubemeet(pg_temp.meet('First'));
select pg_temp.be('b');
select is(pg_temp.lately(), 'podium:First:333:1Dave,2Bob,3Carol',
  'the event you reached the first three in, and no first results as records');
select results_eq($$select people_count, happened_at, event_name from public.list_home_lately()$$,
  $$values (3, now(), '3x3')$$, 'what the card shows');
select pg_temp.be('d');
select is(pg_temp.lately(), 'podium:First:333:1Dave,2Bob,3Carol', 'your best event, not the first one');
select pg_temp.be('c');
select is(pg_temp.lately(), 'podium:First:222:1Carol,2Dave',
  'someone with only DNFs has no place, so two people');
select pg_temp.be('a');
select is(pg_temp.lately(), null, 'not for someone who was not in it and has no friend in it');
reset role;
update public.cubemeets set finished_at = now() - interval '2 days',
  published_at = now() - interval '2 days', starts_at = now() - interval '2 days' where name = 'First';
set local role authenticated;

-- The second one breaks records. Nobody of bob's is in it, and bob is not in the club.
select pg_temp.make('Second', true, current_date - 1);
select pg_temp.join('Second', 'ad');
select pg_temp.start('Second');
select pg_temp.solve('Second', '222', 'd', 200);
select pg_temp.solve('Second', '222', 'a', 390);
select pg_temp.solve('Second', '333', 'a', 900);
select pg_temp.solve('Second', '333', 'd', 1500);
select public.conclude_cubemeet(pg_temp.meet('Second'));
reset role;
update public.cubemeets set starts_at = now() - interval '1 day', published_at = now() - interval '1 day'
  where name = 'Second';
set local role authenticated;
select is(pg_temp.lately(),
  'podium:Second:333:1Alice,2Dave record:Second:333:average:910:Alice record:Second:222:average:210:Dave',
  'podium first, your own record before the others, average before single');
select is((select community_name from public.list_home_lately() where kind = 'record' limit 1), 'Club hl',
  'a record names the community');
select pg_temp.be('b');
select is(pg_temp.lately(), 'podium:First:333:1Dave,2Bob,3Carol', 'no records of a club you are not in');
select public.join_community(current_setting('test.club')::uuid);
select is(pg_temp.lately(),
  'record:Second:333:average:910:Alice record:Second:222:average:210:Dave podium:First:333:1Dave,2Bob,3Carol',
  'in the club you see its records, the newest first');
select is((select count(*)::int from public.list_home_lately(1)), 1, 'as many as asked for');
select pg_temp.be('c');
select is(pg_temp.lately(), 'podium:First:222:1Carol,2Dave', 'still not for the others');

-- A third one takes one of them away
select pg_temp.make('Third', true, current_date);
select pg_temp.join('Third', 'c');
select pg_temp.start('Third');
select pg_temp.solve('Third', '222', 'c', 150);
select pg_temp.solve('Third', '333', 'c', 2000);
select public.conclude_cubemeet(pg_temp.meet('Third'));
reset role;
update public.cubemeets set finished_at = now() - interval '1 day' where name = 'Second';
set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.lately(),
  'podium:Third:333:1Carol record:Third:222:average:160:Carol record:Second:333:average:910:Alice'
    || ' podium:First:333:1Dave,2Bob,3Carol',
  'a friend''s podium counts, and only the record that still stands shows');
reset role;
update public.cubemeets set finished_at = now() - interval '31 days' where name = 'First';
update public.cubemeets set finished_at = now() - interval '40 days' where name in ('Second', 'Third');
set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.lately(), null, 'gone after 30 days');

-- Friends who are going
select pg_temp.make('Next', false, current_date + 7);
select pg_temp.join('Next', 'd');
select pg_temp.be('b');
select is(pg_temp.lately(), null, 'someone who only asked to be friends does not count');
select pg_temp.join('Next', 'c');
select pg_temp.be('b');
select is(pg_temp.lately(), 'friends:Next:Carol', 'a friend is going');
select results_eq($$select people_count, start_date, location_type from public.list_home_lately()$$,
  $$select 1, current_date + 7, 'none'$$, 'when and where');
select pg_temp.be('c');
select is(pg_temp.lately(), null, 'not for one you are in');
reset role;
update public.cubemeets set registration_capacity = 2 where name = 'Next';
set local role authenticated;
select pg_temp.be('b');
select is(pg_temp.lately(), null, 'not when it is full');
reset role;
update public.cubemeets set registration_capacity = null, registration_deadline = now() - interval '1 hour'
  where name = 'Next';
set local role authenticated;
select is(pg_temp.lately(), null, 'not after its deadline');
reset role;
update public.cubemeets set registration_override = 'open' where name = 'Next';
set local role authenticated;
select is(pg_temp.lately(), 'friends:Next:Carol', 'unless it was opened by hand');
reset role;
update public.cubemeets set registration_override = 'closed' where name = 'Next';
set local role authenticated;
select is(pg_temp.lately(), null, 'not when it was closed by hand');
reset role;
update public.cubemeets set registration_override = null, registration_deadline = null,
  start_date = current_date - 2 where name = 'Next';
set local role authenticated;
select is(pg_temp.lately(), null, 'not when its day is over');
reset role;
update public.cubemeets set start_date = current_date + 7 where name = 'Next';
delete from public.friendships where status = 'accepted';
set local role authenticated;
select is(pg_temp.lately(), null, 'not without friends');

select * from finish();
rollback;
