begin;

select plan(45);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ev', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ev', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ev', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_ev', 'Dave', 'test', now());

-- Permissions and the catalog (as the test owner)
select is(
  has_function_privilege('anon', 'public.add_cubemeet_events(uuid, text[])', 'execute'),
  false, 'anon cannot execute add_cubemeet_events');
select is(
  has_function_privilege('authenticated', 'public.add_cubemeet_events(uuid, text[])', 'execute'),
  true, 'authenticated can execute add_cubemeet_events');
select is(
  has_function_privilege('anon', 'public.remove_cubemeet_event(uuid, text)', 'execute'),
  false, 'anon cannot execute remove_cubemeet_event');
select is(
  has_function_privilege('authenticated', 'public.remove_cubemeet_event(uuid, text)', 'execute'),
  true, 'authenticated can execute remove_cubemeet_event');
select is(
  has_function_privilege('anon', 'public.list_cubemeet_events(uuid)', 'execute'),
  false, 'anon cannot execute list_cubemeet_events');
select is(
  has_function_privilege('authenticated', 'public.list_cubemeet_events(uuid)', 'execute'),
  true, 'authenticated can execute list_cubemeet_events');
select is(
  (select count(*) from public.event_catalog),
  18::bigint, 'the catalog holds the 17 WCA events and FTO');
select is(
  (select count(distinct sort_order) from public.event_catalog),
  18::bigint, 'every event has its own place in the order');
select is(
  (select string_agg(code, ',' order by sort_order) from public.event_catalog),
  '333,222,444,555,666,777,333bf,333fm,333oh,clock,minx,pyram,skewb,sq1,fto,444bf,555bf,333mbf',
  'the catalog is in the WCA order with FTO after Square-1');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select * from public.event_catalog$$,
  '42501', null, 'anon cannot read the catalog');
select throws_ok(
  $$select * from public.cubemeet_events$$,
  '42501', null, 'anon cannot read the events of a Cubemeet');
select throws_ok(
  $$select public.add_cubemeet_events('00000000-0000-0000-0000-000000000000', array['333'])$$,
  '42501', null, 'anon cannot add events');

-- Alice publishes a Cubemeet and saves a draft, and appoints Bob
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Events Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Events Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Events Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Events Test Draft'), true);
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob as an organizer');

-- The creator adds events; adding one that is already there is harmless
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222'])$$,
  'alice adds 3x3 and 2x2');
select is(
  (select count(*) from public.cubemeet_events
    where cubemeet_id = current_setting('test.meet')::uuid),
  2::bigint, 'two events are on the Cubemeet');
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['222', '444'])$$,
  'alice adds 2x2 again and 4x4');
select is(
  (select string_agg(code, ',') from public.list_cubemeet_events(current_setting('test.meet')::uuid)),
  '333,222,444', 'the list is in catalog order with no duplicate');

-- Refused adds change nothing
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['555', 'nope'])$$,
  'P0001', 'invalid_events', 'one unknown code refuses the whole add');
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array[]::text[])$$,
  'P0001', 'invalid_events', 'an empty list is refused');
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, null)$$,
  'P0001', 'invalid_events', 'a missing list is refused');
select is(
  (select count(*) from public.cubemeet_events
    where cubemeet_id = current_setting('test.meet')::uuid),
  3::bigint, 'the refused adds changed nothing');

-- Bob is an organizer: he can add and remove
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['555'])$$,
  'bob adds 5x5');
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '222')$$,
  'bob removes 2x2');
select is(
  (select string_agg(code, ',') from public.list_cubemeet_events(current_setting('test.meet')::uuid)),
  '333,444,555', 'the list follows the changes');
select throws_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '222')$$,
  'P0001', 'event_not_found', 'an event that is already gone cannot be removed again');
select throws_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, 'nope')$$,
  'P0001', 'event_not_found', 'an unknown code cannot be removed');

-- Carol is a stranger: she can read the list but not change it
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['666'])$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot add events');
select throws_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot remove events');
select is(
  (select string_agg(code, ',') from public.list_cubemeet_events(current_setting('test.meet')::uuid)),
  '333,444,555', 'a stranger can read the events of a published Cubemeet');
select throws_ok(
  $$insert into public.cubemeet_events (cubemeet_id, event_code)
    values (current_setting('test.meet')::uuid, '666')$$,
  '42501', null, 'nobody inserts event rows directly');
select throws_ok(
  $$delete from public.cubemeet_events where cubemeet_id = current_setting('test.meet')::uuid$$,
  '42501', null, 'nobody deletes event rows directly');

-- Drafts, missing Cubemeets and deleted profiles
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.draft')::uuid, array['333'])$$,
  'P0001', 'cubemeet_not_found', 'a draft has no events');
select throws_ok(
  $$select public.add_cubemeet_events('00000000-0000-0000-0000-000000000000', array['333'])$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist has no events');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333'])$$,
  'P0001', 'not_signed_in', 'a deleted profile cannot add events');

-- Concluded: no changes, but the list stays readable
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['666'])$$,
  'P0001', 'invalid_status', 'events of a concluded Cubemeet cannot be added');
select throws_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'invalid_status', 'events of a concluded Cubemeet cannot be removed');
select is(
  (select string_agg(code, ',') from public.list_cubemeet_events(current_setting('test.meet')::uuid)),
  '333,444,555', 'the events of a concluded Cubemeet stay readable');

-- A retired event stays on its Cubemeet and can be removed, but cannot be added; deleting the
-- Cubemeet deletes its events
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Events Retire Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a second Cubemeet');
select set_config('test.meet2',
  (select id::text from public.cubemeets where name = 'Events Retire Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet2')::uuid, array['333', 'clock'])$$,
  'alice adds 3x3 and Clock');
reset role;
update public.event_catalog set is_active = false where code = 'clock';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet2')::uuid, array['clock'])$$,
  'P0001', 'invalid_events', 'a retired event cannot be added');
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet2')::uuid, 'clock')$$,
  'a retired event can still be removed');
select is(
  (select count(*) from public.cubemeet_events
    where cubemeet_id = current_setting('test.meet2')::uuid),
  1::bigint, 'only 3x3 is left');
reset role;
delete from public.cubemeets where id = current_setting('test.meet2')::uuid;
select is(
  (select count(*) from public.cubemeet_events
    where cubemeet_id = current_setting('test.meet2')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its events');

select * from finish();
rollback;
