begin;

select plan(43);

-- Four people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_s', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_s', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_s', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_s', 'Erin', 'test');

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon', 'public.update_registration_settings(uuid, integer, timestamptz, text)', 'execute'),
  false, 'anon cannot execute update_registration_settings');
select is(
  has_function_privilege('authenticated', 'public.update_registration_settings(uuid, integer, timestamptz, text)', 'execute'),
  true, 'authenticated can execute update_registration_settings');
select is(has_function_privilege('anon', 'public.get_registration(uuid)', 'execute'),
  false, 'anon cannot execute get_registration');
select is(has_function_privilege('authenticated', 'public.get_registration(uuid)', 'execute'),
  true, 'authenticated can execute get_registration');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.update_registration_settings('00000000-0000-0000-0000-000000000000', null, null, null)$$,
  '42501', null, 'anon cannot change registration settings');

-- Alice publishes a Cubemeet and saves a draft, appoints Bob, and registers
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Settings Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Settings Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Settings Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Settings Test Draft'), true);
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob as an organizer');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice registers');

-- Bob and Carol register
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob registers');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol registers');

-- Carol is only a participant
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'a participant cannot manage registration');
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 5, null, null)$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot change the settings');

-- Erin is a stranger
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 5, null, null)$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot change the settings');
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'a stranger cannot manage registration');

-- Bob (organizer) and Alice (creator) can manage
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'an organizer can manage registration');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'the creator can manage registration');
select is(
  (select manual_override from public.get_registration(current_setting('test.meet')::uuid)),
  null::text, 'a new Cubemeet follows the rules (no manual switch)');

-- Alice sets a capacity and a deadline
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 5, now() + interval '2 days', null::text)$$,
  'alice sets a capacity and a deadline');
select is(
  (select capacity from public.get_registration(current_setting('test.meet')::uuid)),
  5, 'the capacity is saved');
select is(
  (select deadline is not null from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'the deadline is saved');
select is(
  (select count(*) from public.notifications
    where type = 'registration_deadline_changed' and cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'the person who changed the deadline is not notified');

-- The other participants were told
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'registration_deadline_changed' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'carol got a deadline notification');
select is(
  (select actor_id from public.notifications
    where type = 'registration_deadline_changed' and cubemeet_id = current_setting('test.meet')::uuid),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'the deadline notification names alice');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'registration_deadline_changed' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'bob got a deadline notification');

-- Same deadline again, lower capacity: nobody is removed and nobody is notified again
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.dl',
  (select deadline::text from public.get_registration(current_setting('test.meet')::uuid)), true);
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 2, current_setting('test.dl')::timestamptz, null::text)$$,
  'alice lowers the capacity below the number registered');
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'full', 'a capacity below the count shows full and removes nobody');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'registration_deadline_changed' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'an unchanged deadline sends no new notification');

-- Validation and the manual switch
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 0, null, null::text)$$,
  'P0001', 'invalid_capacity', 'a capacity of 0 is refused');
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, null, null, 'maybe')$$,
  'P0001', 'invalid_override', 'an unknown override is refused');
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, null, current_setting('test.dl')::timestamptz, 'closed')$$,
  'alice closes registration by hand');
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'closed', 'registration closed by hand shows closed');
select is(
  (select manual_override from public.get_registration(current_setting('test.meet')::uuid)),
  'closed', 'the manual switch is closed');
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, null, current_setting('test.dl')::timestamptz, 'open')$$,
  'alice reopens registration while the deadline is still ahead');
select is(
  (select manual_override from public.get_registration(current_setting('test.meet')::uuid)),
  null::text, 'reopening before the deadline goes back to following the rules');

-- A deadline in the past closes registration; reopening by hand ignores it
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, null, now() - interval '1 day', null::text)$$,
  'alice sets a deadline in the past');
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'deadline_passed', 'a deadline in the past closes registration');
select lives_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, null, now() - interval '1 day', 'open')$$,
  'alice reopens registration after the deadline');
select is(
  (select state from public.get_registration(current_setting('test.meet')::uuid)),
  'open', 'a reopened Cubemeet ignores a passed deadline');

-- Concluded and drafts
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 5, null, null::text)$$,
  'P0001', 'invalid_status', 'nobody can change the settings of a concluded Cubemeet');
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'a concluded Cubemeet cannot be managed');
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.meet')::uuid, 5, null, null::text)$$,
  'P0001', 'cubemeet_not_found', 'a stranger gets not found on a concluded Cubemeet');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_registration_settings(current_setting('test.draft')::uuid, 5, null, null::text)$$,
  'P0001', 'cubemeet_not_found', 'a draft has no registration settings');

select * from finish();
rollback;
