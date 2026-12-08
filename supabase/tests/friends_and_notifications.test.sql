begin;

select plan(68);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alicezq_t', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bobzq_t', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carolzq_t', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'davezq_t', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'xbobzq_t', 'Aaron', 'test');

insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'erinzq_t', 'Erin', 'test', now());

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.send_friend_request(uuid)', 'execute'),
  false, 'anon cannot execute send_friend_request');
select is(has_function_privilege('authenticated', 'public.send_friend_request(uuid)', 'execute'),
  true, 'authenticated can execute send_friend_request');
select is(has_function_privilege('anon', 'public.search_users(text, integer)', 'execute'),
  false, 'anon cannot execute search_users');
select is(has_function_privilege('authenticated', 'public.clear_notifications()', 'execute'),
  true, 'authenticated can execute clear_notifications');
select is(has_function_privilege('authenticated', 'public.release_user_social(uuid)', 'execute'),
  false, 'authenticated cannot execute release_user_social');
select is(has_function_privilege('service_role', 'public.release_user_social(uuid)', 'execute'),
  true, 'service_role can execute release_user_social');
select is(has_table_privilege('anon', 'public.friendships', 'select'),
  false, 'anon cannot read friendships');
select is(has_table_privilege('authenticated', 'public.friendships', 'insert'),
  false, 'authenticated cannot insert into friendships directly');
select is(has_table_privilege('authenticated', 'public.notifications', 'update'),
  false, 'authenticated cannot update notifications directly');
select is(has_table_privilege('authenticated', 'public.notifications', 'delete'),
  false, 'authenticated cannot delete notifications directly');

-- Signed out
set local role anon;
select throws_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  '42501', null, 'anon cannot send a friend request');

-- Signed in with no user
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'P0001', 'not_signed_in', 'no user means no request');

-- Alice sends Bob a request
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'alice sends bob a request');
select throws_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'P0001', 'already_requested', 'a second request to the same person is refused');
select throws_ok(
  $$select public.send_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid)$$,
  'P0001', 'cannot_friend_self', 'you cannot send a request to yourself');
select throws_ok(
  $$select public.send_friend_request('99999999-9999-9999-9999-999999999999'::uuid)$$,
  'P0001', 'user_not_found', 'an unknown person cannot get a request');

-- Bob
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*) from public.notifications
    where type = 'friend_request_received' and actor_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint, 'bob got a request received notification');
select throws_ok(
  $$select public.send_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid)$$,
  'P0001', 'incoming_request_exists', 'bob cannot send a request while alice has one pending');
select is((select count(*) from public.friendships), 1::bigint,
  'bob sees the pending request');

-- Carol cannot see a pending request between two other people
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select count(*) from public.friendships where status = 'pending'), 0::bigint,
  'carol cannot see alice and bob''s pending request');

-- Bob rejects
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, false)$$,
  'bob rejects the request');
select is((select count(*) from public.friendships), 0::bigint,
  'a rejected request leaves no row');
select throws_ok(
  $$select public.respond_to_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, false)$$,
  'P0001', 'no_pending_request', 'rejecting twice is refused');

-- Alice can send again at any time
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'alice can send a request again right after a rejection');

-- Carol is not the addressee
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$select public.respond_to_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, true)$$,
  'P0001', 'no_pending_request', 'only the addressee can accept');

-- Bob accepts
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, true)$$,
  'bob accepts the request');

-- Alice
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from public.notifications
    where type = 'friend_request_accepted' and actor_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  1::bigint, 'alice got a request accepted notification');
select throws_ok(
  $$select public.send_friend_request('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'P0001', 'already_friends', 'friends cannot send each other requests');

-- Friend lists are visible to every logged-in user
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is((select count(*) from public.friendships where status = 'accepted'), 1::bigint,
  'carol can see that alice and bob are friends');

-- Cancel a request: Dave's notification goes with it
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.send_friend_request('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'alice sends dave a request');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is((select count(*) from public.notifications), 1::bigint,
  'dave got a notification');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.cancel_friend_request('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'alice cancels the request to dave');
select throws_ok(
  $$select public.cancel_friend_request('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'P0001', 'no_pending_request', 'cancelling twice is refused');
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is((select count(*) from public.notifications), 0::bigint,
  'a cancelled request removes dave''s notification');

-- Notification actions as Bob (he has two unread request notifications)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*) from public.notifications where read_at is null), 2::bigint,
  'bob has two unread notifications');
select lives_ok(
  $$select public.mark_notification_read((select id from public.notifications order by id limit 1))$$,
  'bob marks one notification read');
select is((select count(*) from public.notifications where read_at is null), 1::bigint,
  'one unread notification is left');

-- Keep the id of one of Alice's notifications to try it as Bob
reset role;
create temp table t_alice_note as
  select id from public.notifications
  where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' limit 1;
grant select on t_alice_note to authenticated;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);

select throws_ok(
  $$select public.mark_notification_read((select id from t_alice_note))$$,
  'P0001', 'notification_not_found', 'bob cannot mark alice''s notification');
select throws_ok(
  $$select public.delete_notification((select id from t_alice_note))$$,
  'P0001', 'notification_not_found', 'bob cannot delete alice''s notification');
select lives_ok($$select public.mark_all_notifications_read()$$, 'bob marks all read');
select is((select count(*) from public.notifications where read_at is null), 0::bigint,
  'no unread notification is left');
select lives_ok(
  $$select public.delete_notification((select id from public.notifications order by id limit 1))$$,
  'bob deletes one notification');
select is((select count(*) from public.notifications), 1::bigint,
  'one notification is left');
select lives_ok($$select public.clear_notifications()$$, 'bob clears all notifications');
select is((select count(*) from public.notifications), 0::bigint,
  'bob has no notifications');

reset role;
select is((select count(*) from public.notifications
    where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1::bigint,
  'alice''s notification was not touched by bob');
set local role authenticated;

-- Carol sends Alice a request (for the search checks)
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$select public.send_friend_request('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid)$$,
  'carol sends alice a request');

-- Search as Alice
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(array(select display_name from public.search_users('bobzq')),
  array['Bob', 'Aaron'], 'names that start with the text come before names that contain it');
select is((select relationship from public.search_users('bobzq') where username = 'bobzq_t'),
  'friends', 'bob shows as a friend');
select is((select relationship from public.search_users('carolzq')),
  'request_received', 'carol shows as a request received');
select is((select relationship from public.search_users('davezq')),
  'none', 'dave shows as no relationship');
select is((select count(*) from public.search_users('a')), 0::bigint,
  'one character returns nothing');
select is((select count(*) from public.search_users('alicezq')), 0::bigint,
  'you are not in your own results');
select is((select count(*) from public.search_users('erinzq')), 0::bigint,
  'a deleted account is not found');
select is((select count(*) from public.search_users('zq_t')), 4::bigint,
  'an underscore is matched literally');
select is((select count(*) from public.search_users('%t')), 0::bigint,
  'a percent sign is matched literally');
select is((select count(*) from public.search_users('zq_t', 2)), 2::bigint,
  'the limit is respected');

-- A sent request shows as request_sent
select lives_ok(
  $$select public.send_friend_request('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'::uuid)$$,
  'alice sends aaron a request');
select is((select relationship from public.search_users('xbobzq')),
  'request_sent', 'aaron shows as a request sent');
select lives_ok(
  $$select public.cancel_friend_request('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'::uuid)$$,
  'alice cancels the request to aaron');

-- Unfriend
select throws_ok(
  $$select public.remove_friend('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'P0001', 'not_a_friend', 'you cannot unfriend someone who is not a friend');
select lives_ok(
  $$select public.remove_friend('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'alice unfriends bob');
select is((select count(*) from public.friendships where status = 'accepted'), 0::bigint,
  'no friendship is left');

-- Account deletion helper (as the test owner, like the service role)
reset role;
select lives_ok(
  $$select public.release_user_social('cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid)$$,
  'release_user_social runs for carol');
select is((select count(*) from public.friendships
    where requester_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
       or addressee_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'), 0::bigint,
  'carol has no friendships left');
select is((select count(*) from public.notifications
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
       or actor_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'), 0::bigint,
  'carol has no notifications received or caused');

-- The cap of 100 pending requests
insert into public.profiles (id, username, display_name, terms_accepted_version)
select gen_random_uuid(), 'cap_' || g, 'Cap ' || g, 'test'
from generate_series(1, 100) as g;

insert into public.friendships (requester_id, addressee_id, status)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', p.id, 'pending'
from public.profiles p
where left(p.username, 4) = 'cap_';

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.send_friend_request('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'P0001', 'too_many_pending', 'the 101st pending request is refused');

reset role;
delete from public.friendships
where id = (select id from public.friendships
  where requester_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' limit 1);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.send_friend_request('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid)$$,
  'a request is allowed again once one is below the cap');

select * from finish();
rollback;
