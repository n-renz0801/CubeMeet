begin;

select plan(33);

-- Six people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_p', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_p', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_p', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_p', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_p', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_p', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon', 'public.remove_participant(uuid, uuid)', 'execute'),
  false, 'anon cannot execute remove_participant');
select is(
  has_function_privilege('authenticated', 'public.remove_participant(uuid, uuid)', 'execute'),
  true, 'authenticated can execute remove_participant');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.remove_participant('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot remove a participant');

-- Alice publishes a Cubemeet and saves a draft, appoints Bob, and registers
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Remove Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Remove Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Remove Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Remove Test Draft'), true);
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob as an organizer');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice registers');

-- Bob, Carol and Frank register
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
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'frank registers');

-- Carol is only a participant: she cannot remove anyone
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff')$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot remove a participant');

-- Erin is a stranger
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot remove a participant');

-- Bob (organizer): plain participants only
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cannot_remove_creator', 'an organizer cannot remove the creator');
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'not_allowed', 'an organizer cannot remove an organizer');
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')$$,
  'P0001', 'not_a_participant', 'someone who is not registered cannot be removed');
select lives_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'bob removes carol');
select is(
  (select count(*) from public.cubemeet_participants
    where cubemeet_id = current_setting('test.meet')::uuid),
  3::bigint, 'three participants are left');

-- Carol was told (no actor) and is no longer registered
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'removed_from_cubemeet' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'carol got a removal notification');
select is(
  (select actor_id from public.notifications
    where type = 'removed_from_cubemeet' and cubemeet_id = current_setting('test.meet')::uuid),
  null::uuid, 'the removal notification has no actor');
select is(
  (select is_registered from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'carol is no longer registered');

-- Nobody else was told
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'removed_from_cubemeet' and cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'the organizer who removed her got no removal notification');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'removed_from_cubemeet' and cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'the creator got no removal notification');

-- A removed person registers again with a clean row
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol registers again');

-- The creator can remove an organizer's registration; the organizer role stays
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice removes bob from the participants');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select can_manage from public.get_registration(current_setting('test.meet')::uuid)),
  true, 'bob is still an organizer');
select is(
  (select is_registered from public.get_registration(current_setting('test.meet')::uuid)),
  false, 'bob is no longer registered');

-- The creator is never removable, not even by the creator
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cannot_remove_creator', 'the creator cannot remove themselves');
select lives_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff')$$,
  'alice removes frank');
select is(
  (select count(*) from public.cubemeet_participants
    where cubemeet_id = current_setting('test.meet')::uuid),
  2::bigint, 'alice and carol are left');

-- Drafts and missing Cubemeets
select throws_ok(
  $$select public.remove_participant(current_setting('test.draft')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'a draft has no participants to remove');
select throws_ok(
  $$select public.remove_participant('00000000-0000-0000-0000-000000000000', 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist has no participants to remove');

-- A deleted profile is treated as signed out
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'not_signed_in', 'a deleted profile cannot remove a participant');

-- Concluded: no removals
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'invalid_status', 'nobody can remove a participant of a concluded Cubemeet');

select * from finish();
rollback;
