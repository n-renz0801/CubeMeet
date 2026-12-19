begin;

select plan(25);

-- Two people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_u', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_u', 'Bob', 'test');

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon', 'public.discover_cubemeets(text,integer,integer)', 'execute'),
  false, 'anon cannot execute discover_cubemeets');
select is(
  has_function_privilege('authenticated', 'public.discover_cubemeets(text,integer,integer)', 'execute'),
  true, 'authenticated can execute discover_cubemeets');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select * from public.discover_cubemeets('x')$$,
  '42501', null, 'anon cannot list Cubemeets');

-- Alice creates a community and publishes the Cubemeets (every test name starts with "Dz" so the
-- searches below ignore any other data in the local database)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Dz Alice Club', null, 'open')$$,
  'alice creates a community');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Zeta Upcoming', null, 'none', null, null, null, null, null, '2027-08-01', '10:00', '2027-08-01', '18:00', 'UTC', (select id from public.communities where name = 'Dz Alice Club'))$$,
  'alice publishes Zeta in her community');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Alpha Upcoming', null, 'none', null, null, null, null, null, '2027-05-01', '09:00', '2027-05-01', '17:00', 'UTC', null)$$,
  'alice publishes Alpha');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Sale 50% Off', null, 'none', null, null, null, null, null, '2027-09-01', '09:00', '2027-09-01', '17:00', 'UTC', null)$$,
  'alice publishes Sale 50%');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Sale 500 Off', null, 'none', null, null, null, null, null, '2027-09-02', '09:00', '2027-09-02', '17:00', 'UTC', null)$$,
  'alice publishes Sale 500');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Undated Upcoming', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet with no dates');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Running Now', null, 'none', null, null, null, null, null, '2027-04-01', '09:00', '2027-04-01', '17:00', 'UTC', null)$$,
  'alice publishes the one that will be Ongoing');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Old Done A', null, 'none', null, null, null, null, null, '2027-02-01', '09:00', '2027-02-02', '17:00', 'UTC', null)$$,
  'alice publishes the first that will be Concluded');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Dz Old Done B', null, 'none', null, null, null, null, null, '2027-03-01', '09:00', '2027-03-02', '17:00', 'UTC', null)$$,
  'alice publishes the second that will be Concluded');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Dz Hidden Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');

-- Only the database owner can move a Cubemeet to Ongoing or Concluded (nothing in the app does yet)
reset role;
update public.cubemeets set status = 'ongoing' where name = 'Dz Running Now';
update public.cubemeets set status = 'concluded' where name in ('Dz Old Done A', 'Dz Old Done B');

-- Alice's own draft never shows in Discover
set local role authenticated;
select is(
  (select count(*)::int from public.discover_cubemeets('DZ') where name = 'Dz Hidden Draft'),
  0, 'the creator does not see her own draft in Discover');

-- Bob reads the list
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select array_agg(name) from public.discover_cubemeets('DZ')),
  array['Dz Running Now', 'Dz Alpha Upcoming', 'Dz Zeta Upcoming', 'Dz Sale 50% Off',
    'Dz Sale 500 Off', 'Dz Undated Upcoming', 'Dz Old Done B', 'Dz Old Done A']::text[],
  'Ongoing first, then Upcoming by start (undated last), then Concluded by newest end');
select is(
  (select count(*)::int from public.discover_cubemeets('DZ') where name = 'Dz Hidden Draft'),
  0, 'another person does not see the draft');

-- Search
select is(
  (select array_agg(name) from public.discover_cubemeets('Dz Sale 50%')),
  array['Dz Sale 50% Off']::text[],
  'a percent sign in the search is a plain character, not a wildcard');
select is(
  (select count(*)::int from public.discover_cubemeets('dz_')),
  0, 'an underscore in the search is a plain character, not a wildcard');
select is(
  (select count(*) from public.discover_cubemeets('   ')) =
    (select count(*) from public.discover_cubemeets(null)),
  true, 'a blank search lists everything, like no search');

-- Paging
select is(
  (select array_agg(name) from public.discover_cubemeets('DZ', 2, 0)),
  array['Dz Running Now', 'Dz Alpha Upcoming']::text[], 'the first page of two');
select is(
  (select array_agg(name) from public.discover_cubemeets('DZ', 2, 2)),
  array['Dz Zeta Upcoming', 'Dz Sale 50% Off']::text[], 'the second page of two');
select is(
  (select count(*)::int from public.discover_cubemeets('DZ', 0, 0)),
  1, 'a limit of 0 is raised to 1');
select is(
  (select name from public.discover_cubemeets('DZ', 1, -5)),
  'Dz Running Now', 'a negative offset counts as 0');

-- Community name
select is(
  (select community_name from public.discover_cubemeets('Dz Zeta')),
  'Dz Alice Club', 'the community name is returned');
select is(
  (select community_name from public.discover_cubemeets('Dz Alpha')),
  null, 'an independent Cubemeet has no community name');

select * from finish();
rollback;
