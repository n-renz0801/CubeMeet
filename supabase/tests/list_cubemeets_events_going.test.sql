begin;

select plan(20);

-- Three people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_gg', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_gg', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_gg', 'Carol', 'test');

-- Permissions of the new helper (as the test owner)
select is(
  has_function_privilege('anon', 'public.cubemeet_going_count(uuid)', 'execute'),
  false, 'anon cannot execute cubemeet_going_count');
select is(
  has_function_privilege('authenticated', 'public.cubemeet_going_count(uuid)', 'execute'),
  true, 'authenticated can execute cubemeet_going_count');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.cubemeet_going_count('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot count the people going');

-- Alice publishes two Cubemeets, saves a draft and gives the first one three events (added out of
-- catalog order on purpose). Every test name starts with "Gz" so the searches ignore other data.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Gz Full Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Gz Empty Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet with no events');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Gz Draft Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.full',
  (select id::text from public.cubemeets where name = 'Gz Full Meet'), true);
select set_config('test.empty',
  (select id::text from public.cubemeets where name = 'Gz Empty Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Gz Draft Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.full')::uuid, array['444', '333', 'fto'])$$,
  'alice adds 4x4, 3x3 and FTO');

-- Bob and Carol register for the first Cubemeet
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.full')::uuid)$$,
  'bob registers');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.full')::uuid)$$,
  'carol registers');

-- Bob reads the list
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select event_codes from public.list_cubemeets(null, 'Gz Full Meet') where name = 'Gz Full Meet'),
  array['333', '444', 'fto']::text[], 'the events come back in catalog order');
select is(
  (select event_names from public.list_cubemeets(null, 'Gz Full Meet') where name = 'Gz Full Meet'),
  (select array_agg(name order by sort_order) from public.event_catalog
    where code in ('333', '444', 'fto')),
  'the event names match the catalog, in the same order');
select is(
  (select event_count from public.list_cubemeets(null, 'Gz Full Meet') where name = 'Gz Full Meet'),
  3, 'the event count is 3');
select is(
  (select going_count from public.list_cubemeets(null, 'Gz Full Meet') where name = 'Gz Full Meet'),
  2, 'two people are going');

-- A Cubemeet with no events and nobody registered
select is(
  (select event_codes from public.list_cubemeets(null, 'Gz Empty Meet') where name = 'Gz Empty Meet'),
  '{}'::text[], 'no events gives an empty list, not null');
select is(
  (select event_count from public.list_cubemeets(null, 'Gz Empty Meet') where name = 'Gz Empty Meet'),
  0, 'no events gives a count of 0');
select is(
  (select going_count from public.list_cubemeets(null, 'Gz Empty Meet') where name = 'Gz Empty Meet'),
  0, 'nobody registered gives a going count of 0');

-- The helper
select is(
  public.cubemeet_going_count(current_setting('test.full')::uuid),
  2, 'the helper counts everyone registered');
select is(
  public.cubemeet_going_count(current_setting('test.draft')::uuid),
  0, 'the helper counts nobody for a draft');

-- Carol withdraws: the count follows
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.full')::uuid)$$,
  'carol withdraws');
select is(
  (select going_count from public.list_cubemeets(null, 'Gz Full Meet') where name = 'Gz Full Meet'),
  1, 'after a withdrawal one person is going');

select * from finish();
rollback;
