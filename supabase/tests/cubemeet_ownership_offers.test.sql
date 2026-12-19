begin;

select plan(66);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_f', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_f', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_f', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_f', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.offer_cubemeet_ownership(uuid, uuid)', 'execute'),
  false, 'anon cannot execute offer_cubemeet_ownership');
select is(
  has_function_privilege('authenticated', 'public.offer_cubemeet_ownership(uuid, uuid)', 'execute'),
  true, 'authenticated can execute offer_cubemeet_ownership');
select is(has_function_privilege('anon', 'public.respond_to_cubemeet_offer(uuid, boolean)', 'execute'),
  false, 'anon cannot execute respond_to_cubemeet_offer');
select is(
  has_function_privilege('authenticated', 'public.respond_to_cubemeet_offer(uuid, boolean)', 'execute'),
  true, 'authenticated can execute respond_to_cubemeet_offer');
select is(has_function_privilege('anon', 'public.withdraw_cubemeet_offer(uuid)', 'execute'),
  false, 'anon cannot execute withdraw_cubemeet_offer');
select is(has_function_privilege('authenticated', 'public.withdraw_cubemeet_offer(uuid)', 'execute'),
  true, 'authenticated can execute withdraw_cubemeet_offer');
select is(has_table_privilege('anon', 'public.cubemeet_ownership_offers', 'select'),
  false, 'anon cannot read the offers table');
select is(has_table_privilege('authenticated', 'public.cubemeet_ownership_offers', 'insert'),
  false, 'authenticated cannot insert into the offers table');
select is(
  has_function_privilege('authenticated', 'public.cubemeets_cancel_offer_on_conclude()', 'execute'),
  false, 'authenticated cannot execute the conclude trigger function');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.offer_cubemeet_ownership('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', null, 'anon cannot offer ownership');

-- Alice publishes one Cubemeet and saves one draft
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Own Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Own Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Own Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Own Test Draft'), true);

-- Offer errors (alice)
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.draft')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'cubemeet_not_found', 'a draft cannot be offered');
select throws_ok(
  $$select public.offer_cubemeet_ownership('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist cannot be offered');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cannot_transfer_to_self', 'the creator cannot offer to themselves');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, '99999999-9999-9999-9999-999999999999')$$,
  'P0001', 'user_not_found', 'an unknown person cannot receive an offer');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'P0001', 'user_not_found', 'a deleted profile cannot receive an offer');

-- Alice offers to bob (bob is not an organizer)
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice offers the Cubemeet to bob');
select is(
  (select status from public.cubemeet_ownership_offers where cubemeet_id = current_setting('test.meet')::uuid),
  'pending', 'the offer is pending');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'offer_pending', 'a second offer is refused while one is pending');

-- Bob (recipient)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select count(*) from public.cubemeet_ownership_offers where cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'bob can read the offer made to him');
select is(
  (select count(*) from public.notifications
    where type = 'ownership_offer_received' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'bob got one ownership_offer_received notification');
select throws_ok(
  $$select public.withdraw_cubemeet_offer(current_setting('test.meet')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'the recipient cannot withdraw the offer');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'the recipient cannot make an offer while not the creator');

-- Carol (not involved)
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.cubemeet_ownership_offers where cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'carol cannot read an offer between others');
select throws_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet')::uuid, true)$$,
  'P0001', 'no_pending_offer', 'carol cannot answer an offer made to bob');

-- Alice withdraws
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_cubemeet_offer(current_setting('test.meet')::uuid)$$,
  'alice withdraws the offer');
select is(
  (select count(*) from public.cubemeet_ownership_offers
    where cubemeet_id = current_setting('test.meet')::uuid and status = 'withdrawn'),
  1::bigint, 'the offer is marked withdrawn');

reset role;
select is(
  (select count(*) from public.notifications
    where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
      and type = 'ownership_offer_received'
      and cubemeet_id = current_setting('test.meet')::uuid),
  0::bigint, 'withdrawing removes the notification of bob');
set local role authenticated;

select throws_ok(
  $$select public.withdraw_cubemeet_offer(current_setting('test.meet')::uuid)$$,
  'P0001', 'no_pending_offer', 'nothing is left to withdraw');

-- Alice offers again, bob declines
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice can offer again after a withdrawal');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet')::uuid, false)$$,
  'bob declines the offer');
select is(
  (select count(*) from public.cubemeet_ownership_offers
    where cubemeet_id = current_setting('test.meet')::uuid and status = 'declined'),
  1::bigint, 'the offer is marked declined');
select is(
  (select creator_id from public.cubemeets where id = current_setting('test.meet')::uuid),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'alice is still the creator after a decline');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'ownership_offer_declined' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'alice got one ownership_offer_declined notification');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet')::uuid, true)$$,
  'P0001', 'no_pending_offer', 'a finished offer cannot be answered again');

-- Alice offers once more, bob accepts
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice offers again after a decline');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet')::uuid, true)$$,
  'bob accepts the offer');
select is(
  (select creator_id from public.cubemeets where id = current_setting('test.meet')::uuid),
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'bob is now the creator');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.meet')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint, 'alice stays an organizer');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.meet')::uuid
      and profile_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  1::bigint, 'bob has exactly one organizer row');
select is(
  (select count(*) from public.notifications
    where type = 'ownership_offer_received'
      and cubemeet_id = current_setting('test.meet')::uuid
      and read_at is null),
  0::bigint, 'the notifications of bob are marked read');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(
  (select count(*) from public.notifications
    where type = 'ownership_offer_accepted' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'alice got one ownership_offer_accepted notification');
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'alice can no longer make an offer');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'the new creator can remove the previous creator as organizer');

-- Recipient who is already an organizer
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Own Test Meet Two', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a second Cubemeet');
select set_config('test.meet2',
  (select id::text from public.cubemeets where name = 'Own Test Meet Two'), true);
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'alice appoints carol');
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'alice offers the second Cubemeet to carol, who is an organizer');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet2')::uuid, true)$$,
  'carol accepts');
select is(
  (select creator_id from public.cubemeets where id = current_setting('test.meet2')::uuid),
  'cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid, 'carol is now the creator');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.meet2')::uuid
      and profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  1::bigint, 'carol still has exactly one organizer row');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.meet2')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint, 'alice stays an organizer of the second Cubemeet');

-- Concluding cancels a pending offer
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Own Test Meet Three', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a third Cubemeet');
select set_config('test.meet3',
  (select id::text from public.cubemeets where name = 'Own Test Meet Three'), true);
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet3')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice offers the third Cubemeet to bob');
select lives_ok(
  $$select public.start_cubemeet(current_setting('test.meet3')::uuid)$$,
  'alice starts the third Cubemeet');
select lives_ok(
  $$select public.conclude_cubemeet(current_setting('test.meet3')::uuid)$$,
  'alice concludes the third Cubemeet');
select is(
  (select count(*) from public.cubemeet_ownership_offers
    where cubemeet_id = current_setting('test.meet3')::uuid and status = 'cancelled'),
  1::bigint, 'concluding cancels the pending offer');

reset role;
select is(
  (select count(*) from public.notifications
    where cubemeet_id = current_setting('test.meet3')::uuid
      and type = 'ownership_offer_received'),
  0::bigint, 'concluding removes the notification of bob');
set local role authenticated;

select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet3')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'invalid_status', 'a Concluded Cubemeet cannot be offered');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.respond_to_cubemeet_offer(current_setting('test.meet3')::uuid, true)$$,
  'P0001', 'no_pending_offer', 'a cancelled offer cannot be accepted');

-- Deleting a Cubemeet deletes its offers and notifications
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Own Test Meet Four', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a fourth Cubemeet');
select set_config('test.meet4',
  (select id::text from public.cubemeets where name = 'Own Test Meet Four'), true);
select lives_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet4')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice offers the fourth Cubemeet to bob');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.meet4')::uuid)$$,
  'alice deletes the fourth Cubemeet');

reset role;
select is(
  (select count(*) from public.cubemeet_ownership_offers where cubemeet_id = current_setting('test.meet4')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its offers');
select is(
  (select count(*) from public.notifications where cubemeet_id = current_setting('test.meet4')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its notifications');
set local role authenticated;

-- A signed-in token without a profile
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.offer_cubemeet_ownership(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'not_signed_in', 'a user without a profile cannot offer');

select * from finish();
rollback;
