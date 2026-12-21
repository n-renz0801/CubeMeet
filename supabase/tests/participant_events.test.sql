begin;

select plan(36);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_pe', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_pe', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_pe', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_pe', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_pe', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_pe', 'Dave', 'test', now());

-- Permissions
select is(
  has_function_privilege('anon', 'public.remove_participant_event(uuid, uuid, text)', 'execute'),
  false, 'anon execute on remove_participant_event');
select is(
  has_function_privilege('authenticated', 'public.remove_participant_event(uuid, uuid, text)', 'execute'),
  true, 'authenticated execute on remove_participant_event');
select is(
  has_function_privilege('anon', 'public.list_cubemeet_participants(uuid, text, integer, integer)', 'execute'),
  false, 'anon execute on list_cubemeet_participants');
select is(
  has_function_privilege('authenticated', 'public.list_cubemeet_participants(uuid, text, integer, integer)', 'execute'),
  true, 'authenticated execute on list_cubemeet_participants');

-- Alice publishes a Cubemeet with three events, saves a draft and appoints Bob
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Pe Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves Pe Meet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Pe Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves Pe Draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Pe Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Pe Draft'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333', '222', '444'])$$,
  'alice adds three events');
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'alice registers');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'bob registers');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['444', '222', '333']::text[])$$,
  'carol registers for three events');
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array[]::text[])$$,
  'frank registers without events');

-- The list carries the events in catalog order
select is(
  (select event_codes from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  array['333', '222', '444']::text[], 'codes are in catalog order');
select is(
  (select event_names from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  array(select name::text from public.event_catalog
    where code in ('333', '222', '444') order by sort_order),
  'names follow the same order');
select is(
  (select event_codes from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where profile_id = 'ffffffff-ffff-ffff-ffff-ffffffffffff'),
  '{}'::text[], 'no events is an empty list');

-- Who may remove
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff', '333')$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot remove anyone');
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '333')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot remove anyone');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '333')$$,
  'P0001', 'cannot_remove_creator', 'an organizer cannot remove the creator');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '333')$$,
  'P0001', 'not_allowed', 'an organizer cannot remove an organizer');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '333')$$,
  'P0001', 'not_a_participant', 'an unregistered person cannot be removed');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff', '333')$$,
  'P0001', 'event_not_found', 'frank is not entered in 3x3');
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '444')$$,
  'bob removes carol from 4x4');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '444')$$,
  'P0001', 'event_not_found', 'she cannot be removed twice');
select is(
  (select event_codes from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  array['333', '222']::text[], 'carol keeps her other events');

-- Only carol is told, with the event and no actor
reset role;
select is(
  (select count(*)::int from public.notifications
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and type = 'removed_from_event'
      and event_code = '444' and actor_id is null and cubemeet_id = current_setting('test.meet')::uuid),
  1, 'carol is told');
select is(
  (select count(*)::int from public.notifications
    where type = 'removed_from_event' and user_id <> 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  0, 'nobody else is told');
select is(
  (select count(*)::int from public.cubemeet_event_registrations
    where cubemeet_id = current_setting('test.meet')::uuid and event_code = '333'),
  3, 'other registrations are untouched');

-- Closed registration does not stop the creator
update public.cubemeets set registration_override = 'closed' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '333')$$,
  'the creator removes an organizer from an event');
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '222')$$,
  'removal works while registration is closed');
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '333')$$,
  'the last event can be removed');
select is(
  (select event_codes from public.list_cubemeet_participants(current_setting('test.meet')::uuid)
    where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  '{}'::text[], 'carol stays registered with no events');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '333')$$,
  'P0001', 'cannot_remove_creator', 'the creator cannot use this on themselves');
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.draft')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '333')$$,
  'P0001', 'cubemeet_not_found', 'a draft has nothing to remove');
select throws_ok(
  $$select public.remove_participant_event('00000000-0000-0000-0000-000000000000', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '333')$$,
  'P0001', 'cubemeet_not_found', 'a missing Cubemeet has nothing to remove');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', '333')$$,
  'P0001', 'not_signed_in', 'a deleted profile is signed out');

-- Concluded: no removals
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '333')$$,
  'P0001', 'invalid_status', 'nothing is removed after conclusion');

select * from finish();
rollback;
