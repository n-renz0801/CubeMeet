begin;

select plan(40);

-- D9: what people without an account can read.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_pb', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_pb', 'Bob', 'test');

-- Who may run them
select is(has_function_privilege('anon',
  'public.list_public_cubemeets(text, text, integer, integer)', 'execute'),
  true, 'anon can execute list_public_cubemeets');
select is(has_function_privilege('anon', 'public.get_public_cubemeet(uuid)', 'execute'),
  true, 'anon can execute get_public_cubemeet');
select is(has_function_privilege('authenticated',
  'public.list_public_cubemeets(text, text, integer, integer)', 'execute'),
  false, 'authenticated cannot execute list_public_cubemeets');
select is(has_function_privilege('authenticated', 'public.get_public_cubemeet(uuid)', 'execute'),
  false, 'authenticated cannot execute get_public_cubemeet');

-- The exact columns: a new one must be added here on purpose
select is(
  (select array_agg(a.name order by a.position) from pg_proc p
   cross join lateral unnest(p.proargnames, p.proargmodes) with ordinality a(name, mode, position)
   where p.oid = 'public.list_public_cubemeets(text, text, integer, integer)'::regprocedure
     and a.mode = 't'),
  array['id', 'name', 'status', 'location_type', 'venue', 'address', 'start_date', 'start_time',
    'end_date', 'end_time', 'time_zone', 'event_codes', 'event_names', 'joining_open','kind'],
  'the list returns only the agreed columns');
select is(
  (select array_agg(a.name order by a.position) from pg_proc p
   cross join lateral unnest(p.proargnames, p.proargmodes) with ordinality a(name, mode, position)
   where p.oid = 'public.get_public_cubemeet(uuid)'::regprocedure and a.mode = 't'),
  array['id', 'name', 'status', 'description', 'location_type', 'venue', 'address', 'start_date',
    'start_time', 'end_date', 'end_time', 'time_zone', 'event_codes', 'event_names', 'live_rounds',
    'joining_open','kind'],
  'one Cubemeet returns only the agreed columns');

-- Alice publishes three and saves a draft. Every name starts with "Qz".
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Qzclub Secret', null, 'open')$$,
  'alice creates a community');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Qz Mall Meet', 'Qzabout text', 'physical', 'Qzvenue Mall', 'Qzcity 100%', 'Qzhidden stairs', null, null, '2027-05-01', '09:00', '2027-05-01', '17:00', 'Asia/Manila', (select id from public.communities where name = 'Qzclub Secret'))$$,
  'alice publishes one with a place');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Qz Online Meet', null, 'online', null, null, null, 'Qzplatform', 'https://example.com/qzlink', '2027-06-01', '09:00', '2027-06-01', '17:00', 'UTC', null)$$,
  'alice publishes one online');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Qz Old Meet', null, 'none', null, null, null, null, null, '2026-06-01', '09:00', '2026-06-01', '17:00', 'UTC', null)$$,
  'alice publishes an old one');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Qz Draft', null, 'physical', 'Qzvenue Hall', 'Qzcity', null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');

reset role;
select set_config('test.mall', (select id::text from public.cubemeets where name = 'Qz Mall Meet'), true);
select set_config('test.online', (select id::text from public.cubemeets where name = 'Qz Online Meet'), true);
select set_config('test.draft', (select id::text from public.cubemeets where name = 'Qz Draft'), true);
update public.cubemeets set status = 'concluded' where name = 'Qz Old Meet';
insert into public.cubemeet_events (cubemeet_id, event_code)
  select current_setting('test.mall')::uuid, code from public.event_catalog where code in ('333', '222')
  on conflict do nothing;
insert into public.cubemeet_participants (cubemeet_id, profile_id)
  values (current_setting('test.mall')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');

-- Signed out: the tables stay closed
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select 1 from public.cubemeets', '42501', null, 'anon cannot read cubemeets');
select throws_ok('select 1 from public.cubemeet_events', '42501', null, 'anon cannot read the events');
select throws_ok('select 1 from public.cubemeet_rounds', '42501', null, 'anon cannot read the rounds');
select throws_ok('select 1 from public.cubemeet_participants', '42501', null,
  'anon cannot read the participants');
select throws_ok('select 1 from public.cubemeet_organizers', '42501', null,
  'anon cannot read the organizers');
select throws_ok('select 1 from public.profiles', '42501', null, 'anon cannot read the profiles');
select throws_ok('select * from public.list_cubemeets()', '42501', null,
  'anon cannot run the list of signed-in people');

-- The list
select is((select array_agg(name) from public.list_public_cubemeets(p_search => 'Qz')),
  array['Qz Mall Meet', 'Qz Online Meet', 'Qz Old Meet']::text[],
  'the list has every published one in order, and no draft');
select is((select array_agg(name) from public.list_public_cubemeets('concluded', 'Qz')),
  array['Qz Old Meet']::text[], 'the status filter works');
select is((select count(*)::int from public.list_public_cubemeets('draft')), 0,
  'asking for drafts gives nothing');
select is((select array_agg(name) from public.list_public_cubemeets(null, 'Qz', 1, 1)),
  array['Qz Online Meet']::text[], 'paging works');
select results_eq(
  $$select venue, address, joining_open from public.list_public_cubemeets(p_search => 'qzvenue')$$,
  $$values ('Qzvenue Mall', 'Qzcity 100%', true)$$, 'the search finds a venue, and no draft');
select is((select array_agg(name) from public.list_public_cubemeets(p_search => 'qzcity 100%')),
  array['Qz Mall Meet']::text[], 'a percent sign is a plain character');
select is((select count(*)::int from public.list_public_cubemeets(p_search => 'qz%city')), 0,
  'a percent sign is not a wildcard');
select is((select count(*)::int from public.list_public_cubemeets(p_search => 'qz_enue')), 0,
  'an underscore is not a wildcard');
select is(
  (select count(*)::int from unnest(array['qzhidden', 'qzlink', 'qzplatform', 'qzclub', 'qzabout',
     'alice_pb']) t(word)
   cross join lateral public.list_public_cubemeets(p_search => t.word)),
  0, 'the search gives no hint of anything else');

-- One Cubemeet
select results_eq(
  $$select name, description, venue, address, time_zone, live_rounds, joining_open
    from public.get_public_cubemeet(current_setting('test.mall')::uuid)$$,
  $$values ('Qz Mall Meet', 'Qzabout text', 'Qzvenue Mall', 'Qzcity 100%', 'Asia/Manila',
    '[]'::jsonb, true)$$, 'one Cubemeet can be read');
select ok(
  (select event_codes @> array['333', '222'] from public.get_public_cubemeet(current_setting('test.mall')::uuid)),
  'with its events');
select is((select count(*)::int from public.get_public_cubemeet(current_setting('test.draft')::uuid)),
  0, 'a draft gives nothing, like one that does not exist');
select is((select count(*)::int from public.get_public_cubemeet('00000000-0000-0000-0000-000000000000')),
  0, 'one that does not exist gives nothing');
select ok(
  (select to_jsonb(t)::text !~* 'qzhidden|qzclub|alice|bob'
   from public.get_public_cubemeet(current_setting('test.mall')::uuid) t),
  'no person, community or way to find the place in the answer');
select ok(
  (select to_jsonb(t)::text !~* 'qzplatform|qzlink|example'
   from public.get_public_cubemeet(current_setting('test.online')::uuid) t),
  'no platform and no meeting link in the answer');

-- Joining: full and closed look the same from outside
reset role;
update public.cubemeets set registration_capacity = 1 where name = 'Qz Mall Meet';
update public.cubemeets set registration_override = 'closed' where name = 'Qz Online Meet';
set local role anon;
select is((select joining_open from public.get_public_cubemeet(current_setting('test.mall')::uuid)),
  false, 'full is not open');
select is((select joining_open from public.get_public_cubemeet(current_setting('test.online')::uuid)),
  false, 'closed is not open');
select is((select joining_open from public.list_public_cubemeets('concluded', 'Qz')),
  false, 'finished is not open');

-- Live rounds
reset role;
update public.cubemeets set status = 'ongoing' where name = 'Qz Mall Meet';
delete from public.cubemeet_rounds where cubemeet_id = current_setting('test.mall')::uuid;
insert into public.cubemeet_rounds (cubemeet_id, event_code, round_number, solve_format, status) values
  (current_setting('test.mall')::uuid, '333', 1, 'ao5', 'completed'),
  (current_setting('test.mall')::uuid, '333', 2, 'ao5', 'ongoing'),
  (current_setting('test.mall')::uuid, '222', 1, 'ao5', 'upcoming');
set local role anon;
select is((select live_rounds from public.get_public_cubemeet(current_setting('test.mall')::uuid)),
  '[{"event": "333", "round": 2, "rounds": 2}]'::jsonb, 'only the live round, with how many there are');
select is((select status from public.get_public_cubemeet(current_setting('test.mall')::uuid)),
  'ongoing', 'and the status');
select is((select (array_agg(name))[1] from public.list_public_cubemeets(p_search => 'Qz')),
  'Qz Mall Meet', 'the live one comes first');
select is((select array_agg(name) from public.list_public_cubemeets('ongoing', 'Qz')),
  array['Qz Mall Meet']::text[], 'the live ones can be asked for');

select * from finish();
rollback;
