begin;

select plan(50);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_ee', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_ee', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_ee', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_ee', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_ee', 'Frank', 'test');

select is(
  (select has_function_privilege('anon', 'public.end_event(uuid, text)', 'execute')),
  false, 'anon execute on end_event');
select is(
  (select has_function_privilege('authenticated', 'public.end_event(uuid, text)', 'execute')),
  true, 'authenticated execute on end_event');
select is(
  (select has_function_privilege('anon', 'public.reopen_event(uuid, text)', 'execute')),
  false, 'anon execute on reopen_event');
select is(
  (select has_function_privilege('authenticated', 'public.reopen_event(uuid, text)', 'execute')),
  true, 'authenticated execute on reopen_event');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Ee Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves Ee Meet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Ee Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves Ee Draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Ee Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Ee Draft'), true);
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
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'carol registers');
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['222']::text[])$$,
  'frank registers');

-- When an event can be ended
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '444')$$,
  'P0001', 'no_rounds', 'an event without rounds cannot be ended');
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select lives_ok(
  $$select public.set_round_status(current_setting('test.r1')::uuid, 'completed')$$,
  'round 1 is completed');
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'rounds_not_completed', 'every round must be completed');
select throws_ok(
  $$select public.reopen_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'event_not_ended', 'a running event cannot be reopened');
-- Completing the last round ends the event by itself (events_finish.test.sql). Reopened by hand,
-- its rounds stay Completed and it can be ended by hand.
select lives_ok(
  $$select public.set_round_status(current_setting('test.r2')::uuid, 'completed')$$,
  'round 2 is completed');
select public.reopen_event(current_setting('test.meet')::uuid, '333');
reset role;
delete from public.notifications where type in ('event_ended', 'event_reopened');
set local role authenticated;
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '555')$$,
  'P0001', 'event_not_found', 'the event must be on the Cubemeet');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'cubemeet_not_found', 'a participant cannot end an event');
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'cubemeet_not_found', 'a stranger cannot end an event');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'an organizer ends 3x3');
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'already_ended', 'it cannot be ended twice');
select is(
  (select array_agg(code order by sort_order) from public.list_cubemeet_events(current_setting('test.meet')::uuid) where is_ended),
  array['333']::text[], 'only 3x3 is ended');
reset role;
select is(
  (select count(*)::int from public.notifications
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and type = 'event_ended' and event_code = '333' and actor_id is null),
  1, 'carol is told');
select is(
  (select count(*)::int from public.notifications
    where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and type = 'event_ended' and event_code = '333' and actor_id is null),
  1, 'alice, registered, is told');
select is(
  (select count(*)::int from public.notifications
    where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and type = 'event_ended' and event_code = '333' and actor_id is null),
  0, 'the person ending it is not told');
select is(
  (select count(*)::int from public.notifications where type = 'event_ended' and user_id = 'ffffffff-ffff-ffff-ffff-ffffffffffff'),
  0, 'frank, in another event, is not told');

-- Only starting and reopening rounds by hand is locked (change_ended_events.test.sql has the rest)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing')$$,
  'P0001', 'event_ended', 'the status is locked');
select lives_ok(
  $$select public.add_round(current_setting('test.meet')::uuid, '222', 'ao5')$$,
  'other events are not locked');

-- Nobody joins or drops an ended event
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select throws_ok(
  $$select public.set_my_events(current_setting('test.meet')::uuid, array['222', '333']::text[])$$,
  'P0001', 'event_ended', 'frank cannot join 3x3');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.set_my_events(current_setting('test.meet')::uuid, array['222']::text[])$$,
  'P0001', 'event_ended', 'carol cannot drop 3x3');
select lives_ok(
  $$select public.set_my_events(current_setting('test.meet')::uuid, array['333', '222']::text[])$$,
  'carol can change her other events');
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[])$$,
  'P0001', 'event_ended', 'a new person cannot pick 3x3');
select lives_ok(
  $$select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['222']::text[])$$,
  'but can register for another event');

-- Reopen
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.reopen_event(current_setting('test.meet')::uuid, '333')$$,
  'alice reopens 3x3');
reset role;
select is(
  (select count(*)::int from public.notifications
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and type = 'event_reopened' and event_code = '333' and actor_id is null),
  1, 'carol is told it reopened');
set local role authenticated;
select set_config('test.r3', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select lives_ok(
  $$select public.set_round_status(current_setting('test.r3')::uuid, 'completed')$$,
  'a new round is added and completed');
select public.reopen_event(current_setting('test.meet')::uuid, '333');
select lives_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'the event is ended again');

-- Leaving and removing still work
select lives_ok(
  $$select public.remove_participant_event(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '333')$$,
  'the creator can remove someone from an ended event');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_from_cubemeet(current_setting('test.meet')::uuid)$$,
  'carol can withdraw');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_cubemeet_event(current_setting('test.meet')::uuid, '333')$$,
  'an ended event can be removed');
select lives_ok(
  $$select set_config('test.r4', public.add_round(current_setting('test.meet')::uuid, '444', 'ao5')::text, true)$$,
  '4x4 gets a round');
select lives_ok(
  $$select public.set_round_status(current_setting('test.r4')::uuid, 'completed')$$,
  'it is completed');
select public.reopen_event(current_setting('test.meet')::uuid, '444');
select lives_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '444')$$,
  '4x4 is ended');

-- Draft, concluded and delete
select throws_ok(
  $$select public.end_event(current_setting('test.draft')::uuid, '333')$$,
  'P0001', 'cubemeet_not_found', 'a draft has no events to end');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.meet')::uuid)$$,
  'a Cubemeet with an ended event can be deleted');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Ee Done', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves another');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Ee Done'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333'])$$,
  'it gets an event');
reset role;
update public.cubemeets set status = 'concluded' where id = current_setting('test.meet')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.end_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'invalid_status', 'nothing is ended after conclusion');
select throws_ok(
  $$select public.reopen_event(current_setting('test.meet')::uuid, '333')$$,
  'P0001', 'invalid_status', 'nothing is reopened after conclusion');

select * from finish();
rollback;
