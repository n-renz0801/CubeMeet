begin;

select plan(14);

-- Three people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_mm', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_mm', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_mm', 'Carol', 'test');

-- Alice: a community, one Cubemeet in it, one outside it, and a draft. Every test name starts
-- with "Mz" so the searches ignore other data.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Mz Alice Club', null, 'open')$$,
  'alice creates a community');
select set_config('test.club',
  (select id::text from public.communities where name = 'Mz Alice Club'), true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Mz Club Meet', null, 'none', null, null, null, null, null, '2027-05-01', '09:00', '2027-05-01', '17:00', 'UTC', current_setting('test.club')::uuid)$$,
  'alice publishes in her community');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Mz Other Meet', null, 'none', null, null, null, null, null, '2027-06-01', '09:00', '2027-06-01', '17:00', 'UTC', null)$$,
  'alice publishes outside it');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Mz Draft Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', current_setting('test.club')::uuid)$$,
  'alice saves a draft in her community');

select is(
  (select array_agg(name) from public.list_cubemeets(null, 'Mz', 21, 0, true)),
  array['Mz Club Meet', 'Mz Other Meet']::text[],
  'mine lists what the caller created, without drafts');
select is(
  (select array_agg(name) from public.list_cubemeets(p_search => 'Mz', p_community_id => current_setting('test.club')::uuid)),
  array['Mz Club Meet']::text[],
  'the community filter lists only its Cubemeets, without drafts');

-- Bob is an organizer of the club meet (inserted as the database owner)
reset role;
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
  select id, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', creator_id from public.cubemeets
  where name = 'Mz Club Meet';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select array_agg(name) from public.list_cubemeets(null, 'Mz', 21, 0, true)),
  array['Mz Club Meet']::text[], 'mine lists what the caller helps to run');

-- Carol is registered for the other one
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.list_cubemeets(null, 'Mz', 21, 0, true)),
  0, 'mine is empty for someone with no part in any of them');
select set_config('test.other',
  (select id::text from public.cubemeets where name = 'Mz Other Meet'), true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.other')::uuid)$$,
  'carol registers');
select is(
  (select array_agg(name) from public.list_cubemeets(null, 'Mz', 21, 0, true)),
  array['Mz Other Meet']::text[], 'mine lists what the caller is registered for');

-- The filters combine, and off means everything
select is(
  (select count(*)::int from public.list_cubemeets('upcoming', 'Mz', 21, 0, true, current_setting('test.club')::uuid)),
  0, 'mine and the community filter work together');
select is(
  (select count(*)::int from public.list_cubemeets('concluded', 'Mz', 21, 0, true)),
  0, 'mine and the status filter work together');
select is(
  (select count(*)::int from public.list_cubemeets(null, 'Mz')),
  2, 'without the new filters the list is as before');
select is(
  (select count(*)::int from public.list_cubemeets(null, 'Mz', 21, 0, null)),
  2, 'a null p_mine counts as off');

select * from finish();
rollback;
