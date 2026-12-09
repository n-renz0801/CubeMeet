begin;

select plan(126);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('3e000001-0000-4000-8000-000000003e00', 'alice_zq3', 'Alice', 'test'),
  ('3e000002-0000-4000-8000-000000003e00', 'bob_zq3', 'Bob', 'test'),
  ('3e000003-0000-4000-8000-000000003e00', 'carol_zq3', 'Carol', 'test'),
  ('3e000004-0000-4000-8000-000000003e00', 'dave_zq3', 'Dave', 'test'),
  ('3e000005-0000-4000-8000-000000003e00', 'erin_zq3', 'Erin', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('3e000006-0000-4000-8000-000000003e00', 'gone_zq3', 'Gone', 'test', now());

-- Permissions (as the test owner)
select is((select count(*) from unnest(array[
    'public.invite_to_community(uuid,uuid)',
    'public.respond_to_community_invitation(uuid,boolean)',
    'public.withdraw_community_invitation(uuid,uuid)',
    'public.start_ownership_transfer(uuid,uuid,boolean)',
    'public.respond_to_ownership_transfer(uuid,boolean)',
    'public.withdraw_ownership_transfer(uuid)']) as s
   where has_function_privilege('anon', s, 'execute')),
  0::bigint, 'anon cannot execute any slice 3e function');
select is((select count(*) from unnest(array[
    'public.invite_to_community(uuid,uuid)',
    'public.respond_to_community_invitation(uuid,boolean)',
    'public.withdraw_community_invitation(uuid,uuid)',
    'public.start_ownership_transfer(uuid,uuid,boolean)',
    'public.respond_to_ownership_transfer(uuid,boolean)',
    'public.withdraw_ownership_transfer(uuid)']) as s
   where has_function_privilege('authenticated', s, 'execute')),
  6::bigint, 'authenticated can execute the six slice 3e functions');
select is(has_function_privilege('authenticated', 'public.close_invitation_on_membership()', 'execute'),
  false, 'authenticated cannot execute the trigger function');
select is((select relrowsecurity from pg_class where oid = 'public.community_invitations'::regclass),
  true, 'RLS is on for community_invitations');
select is(has_table_privilege('anon', 'public.community_invitations', 'select'),
  false, 'anon cannot read community_invitations');
select is((select count(*) from unnest(array['insert','update','delete']) as a
   where has_table_privilege('authenticated', 'public.community_invitations', a)),
  0::bigint, 'authenticated cannot write community_invitations directly');
select is((select relrowsecurity from pg_class where oid = 'public.community_ownership_transfers'::regclass),
  true, 'RLS is on for community_ownership_transfers');
select is(has_table_privilege('anon', 'public.community_ownership_transfers', 'select'),
  false, 'anon cannot read community_ownership_transfers');
select is((select count(*) from unnest(array['insert','update','delete']) as a
   where has_table_privilege('authenticated', 'public.community_ownership_transfers', a)),
  0::bigint, 'authenticated cannot write community_ownership_transfers directly');

-- Signed out, and signed in with no user
set local role anon;
select throws_ok(
  $$select public.invite_to_community(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  '42501', null, 'anon cannot invite');
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'not_signed_in', 'no user cannot invite');
select throws_ok(
  $$select public.respond_to_community_invitation(gen_random_uuid(), true)$$,
  'P0001', 'not_signed_in', 'no user cannot answer an invitation');
select throws_ok(
  $$select public.withdraw_community_invitation(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'not_signed_in', 'no user cannot withdraw an invitation');
select throws_ok(
  $$select public.start_ownership_transfer(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid, true)$$,
  'P0001', 'not_signed_in', 'no user cannot start a transfer');
select throws_ok(
  $$select public.respond_to_ownership_transfer(gen_random_uuid(), true)$$,
  'P0001', 'not_signed_in', 'no user cannot answer a transfer');
select throws_ok(
  $$select public.withdraw_ownership_transfer(gen_random_uuid())$$,
  'P0001', 'not_signed_in', 'no user cannot withdraw a transfer');

-- Alice owns an open and an approval community
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select set_config('t.open', public.create_community('Zq3 Open Club', null, 'open')::text, true);
select set_config('t.appr', public.create_community('Zq3 Approval Club', null, 'approval')::text, true);

-- Invitation errors
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000001-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'cannot_invite_self', 'you cannot invite yourself');
select throws_ok(
  $$select public.invite_to_community(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'community_not_found', 'inviting to an unknown community is refused');
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000099-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'user_not_found', 'an unknown person cannot be invited');
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000006-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'user_not_found', 'a deleted account cannot be invited');
select throws_ok(
  $$select public.respond_to_community_invitation(current_setting('t.open')::uuid, null)$$,
  'P0001', 'invalid_argument', 'a missing accept flag is refused');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'not_owner', 'only the owner can invite');
select throws_ok(
  $$select public.respond_to_community_invitation(current_setting('t.open')::uuid, true)$$,
  'P0001', 'no_pending_invitation', 'there is nothing to accept without an invitation');
select throws_ok(
  $$select public.respond_to_community_invitation(gen_random_uuid(), true)$$,
  'P0001', 'community_not_found', 'answering for an unknown community is refused');

-- Invite Bob to both communities
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites bob to the approval community');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites bob to the open community');
select throws_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'already_invited', 'a second invitation is refused');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.appr')::uuid and invitee_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'pending', 'the owner sees the pending invitation');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select count(*) from public.notifications
   where community_id = current_setting('t.appr')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid
     and type = 'community_invitation_received' and read_at is null),
  1::bigint, 'bob got an unread invitation notification');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.appr')::uuid and invitee_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'pending', 'bob sees his invitation');
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select count(*) from public.community_invitations),
  0::bigint, 'a third person sees no invitations');

-- Accept (approval community) and decline (open community)
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_community_invitation(current_setting('t.appr')::uuid, true)$$,
  'bob accepts the approval invitation');
select is((select status from public.community_members
   where community_id = current_setting('t.appr')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'member', 'accepting makes bob a member without a request');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.appr')::uuid and invitee_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'accepted', 'the invitation is accepted');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.appr')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid
     and type = 'community_invitation_received' and read_at is null),
  0::bigint, 'its notification is read');
select throws_ok(
  $$select public.respond_to_community_invitation(current_setting('t.appr')::uuid, true)$$,
  'P0001', 'no_pending_invitation', 'it cannot be accepted twice');
select lives_ok(
  $$select public.respond_to_community_invitation(current_setting('t.open')::uuid, false)$$,
  'bob declines the open invitation');
select is((select status from public.community_members
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  null, 'declining gives no membership');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.open')::uuid and invitee_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'declined', 'the invitation is declined');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid
     and type = 'community_invitation_received' and read_at is null),
  0::bigint, 'the declined notification is read');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'already_member', 'a member cannot be invited');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid)$$,
  'bob can be invited again after declining');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_community_invitation(current_setting('t.open')::uuid, true)$$,
  'bob accepts in the open community');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.open')::uuid and invitee_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'accepted,declined', 'the declined row is kept as history');

-- Pending join request blocks an invitation; withdraw
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.join_community(current_setting('t.appr')::uuid)$$,
  'carol asks to join');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'has_pending_request', 'someone with a pending request cannot be invited');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites carol to the open community');
select throws_ok(
  $$select public.withdraw_community_invitation(current_setting('t.open')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'no_pending_invitation', 'there is nothing to withdraw for dave');
select throws_ok(
  $$select public.withdraw_community_invitation(gen_random_uuid(), '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'community_not_found', 'withdrawing in an unknown community is refused');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.withdraw_community_invitation(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'not_owner', 'only the owner can withdraw');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_community_invitation(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'alice withdraws the invitation');
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.open')::uuid and invitee_id = '3e000003-0000-4000-8000-000000003e00'::uuid),
  'withdrawn', 'the invitation is withdrawn');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000003-0000-4000-8000-000000003e00'::uuid
     and type = 'community_invitation_received'),
  0::bigint, 'its notification is gone');
select throws_ok(
  $$select public.respond_to_community_invitation(current_setting('t.open')::uuid, true)$$,
  'P0001', 'no_pending_invitation', 'a withdrawn invitation cannot be accepted');

-- An invited person who becomes a member another way
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites carol again');
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.join_community(current_setting('t.open')::uuid)$$,
  'carol taps Join instead');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.open')::uuid and invitee_id = '3e000003-0000-4000-8000-000000003e00'::uuid),
  'accepted,withdrawn', 'joining closes the invitation');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000003-0000-4000-8000-000000003e00'::uuid
     and type = 'community_invitation_received' and read_at is null),
  0::bigint, 'and marks its notification read');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites dave to the approval community');
select set_config('request.jwt.claims',
  '{"sub":"3e000004-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.join_community(current_setting('t.appr')::uuid)$$,
  'dave asks to join instead');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.appr')::uuid and invitee_id = '3e000004-0000-4000-8000-000000003e00'::uuid),
  'pending', 'a join request alone leaves the invitation pending');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_join_request(current_setting('t.appr')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid, true)$$,
  'alice approves dave');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.appr')::uuid and invitee_id = '3e000004-0000-4000-8000-000000003e00'::uuid),
  'accepted', 'approval closes the invitation');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.appr')::uuid, '3e000005-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites erin');
select set_config('request.jwt.claims',
  '{"sub":"3e000005-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.join_community(current_setting('t.appr')::uuid)$$,
  'erin asks to join');
select lives_ok(
  $$select public.respond_to_community_invitation(current_setting('t.appr')::uuid, true)$$,
  'erin accepts the invitation while her request is pending');
select is((select status from public.community_members
   where community_id = current_setting('t.appr')::uuid and user_id = '3e000005-0000-4000-8000-000000003e00'::uuid),
  'member', 'her pending request becomes a membership');

-- The cap of 100 pending invitations
reset role;
insert into public.profiles (id, username, display_name, terms_accepted_version)
select gen_random_uuid(), 'zq3cap_' || g, 'Cap ' || g, 'test'
from generate_series(1, 100) as g;
insert into public.community_invitations (community_id, inviter_id, invitee_id)
select current_setting('t.open')::uuid, '3e000001-0000-4000-8000-000000003e00'::uuid, pr.id
from public.profiles pr
where left(pr.username, 7) = 'zq3cap_';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'too_many_pending', 'the 101st pending invitation is refused');
select lives_ok(
  $$select public.withdraw_community_invitation(current_setting('t.open')::uuid,
    (select id from public.profiles where username = 'zq3cap_1'))$$,
  'withdrawing one frees a place');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'an invitation is allowed again below the cap');

-- Transfer errors (open community: alice owner, bob and carol members)
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000001-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'cannot_transfer_to_self', 'you cannot transfer to yourself');
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid, null)$$,
  'P0001', 'invalid_argument', 'the leave or stay choice is required');
select throws_ok(
  $$select public.start_ownership_transfer(gen_random_uuid(), '3e000002-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'community_not_found', 'an unknown community cannot be transferred');
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000099-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'user_not_found', 'an unknown person cannot receive a community');
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000006-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'user_not_found', 'a deleted account cannot receive a community');
select throws_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, null)$$,
  'P0001', 'invalid_argument', 'a missing accept flag is refused for transfers');
select throws_ok(
  $$select public.withdraw_ownership_transfer(current_setting('t.open')::uuid)$$,
  'P0001', 'no_pending_transfer', 'there is no transfer to withdraw yet');
select throws_ok(
  $$select public.withdraw_ownership_transfer(gen_random_uuid())$$,
  'P0001', 'community_not_found', 'withdrawing for an unknown community is refused');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'not_owner', 'a non-owner cannot start a transfer');
select throws_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'P0001', 'no_pending_transfer', 'there is nothing to accept without a transfer');
select throws_ok(
  $$select public.respond_to_ownership_transfer(gen_random_uuid(), true)$$,
  'P0001', 'community_not_found', 'answering for an unknown community is refused');

-- Start, one pending at a time, visibility, decline, withdraw
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid, false)$$,
  'alice offers the community to bob');
select throws_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid, false)$$,
  'P0001', 'transfer_pending', 'only one transfer can be pending');
select is((select owner_id from public.communities where id = current_setting('t.open')::uuid),
  '3e000001-0000-4000-8000-000000003e00'::uuid, 'alice stays owner until bob accepts');
select is((select string_agg(status, ',' order by status) from public.community_ownership_transfers
   where community_id = current_setting('t.open')::uuid and to_user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'pending', 'alice sees the pending transfer');
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select count(*) from public.community_ownership_transfers),
  0::bigint, 'a third person sees no transfers');
select throws_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'P0001', 'no_pending_transfer', 'only the recipient can accept');
select throws_ok(
  $$select public.withdraw_ownership_transfer(current_setting('t.open')::uuid)$$,
  'P0001', 'not_owner', 'only the owner can withdraw a transfer');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid
     and type = 'community_transfer_received' and read_at is null),
  1::bigint, 'bob got an unread transfer notification');
select lives_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, false)$$,
  'bob declines');
select is((select owner_id from public.communities where id = current_setting('t.open')::uuid),
  '3e000001-0000-4000-8000-000000003e00'::uuid, 'declining keeps the owner');
select is((select string_agg(status, ',' order by status) from public.community_ownership_transfers
   where community_id = current_setting('t.open')::uuid and to_user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'declined', 'the transfer is declined');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid
     and type = 'community_transfer_received' and read_at is null),
  0::bigint, 'its notification is read');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid, false)$$,
  'alice offers the community to dave');
select lives_ok(
  $$select public.withdraw_ownership_transfer(current_setting('t.open')::uuid)$$,
  'alice withdraws it');
select set_config('request.jwt.claims',
  '{"sub":"3e000004-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select is((select string_agg(status, ',' order by status) from public.community_ownership_transfers
   where community_id = current_setting('t.open')::uuid and to_user_id = '3e000004-0000-4000-8000-000000003e00'::uuid),
  'withdrawn', 'the transfer is withdrawn');
select is((select count(*) from public.notifications
   where community_id = current_setting('t.open')::uuid and user_id = '3e000004-0000-4000-8000-000000003e00'::uuid
     and type = 'community_transfer_received'),
  0::bigint, 'its notification is gone');
select throws_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'P0001', 'no_pending_transfer', 'a withdrawn transfer cannot be accepted');

-- Accept with stay (to a member)
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid, false)$$,
  'alice offers bob again and stays');
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'bob accepts');
select is((select owner_id from public.communities where id = current_setting('t.open')::uuid),
  '3e000002-0000-4000-8000-000000003e00'::uuid, 'bob is the owner');
select is((select status from public.community_members
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'member', 'bob keeps his member row');
select is((select status from public.community_members
   where community_id = current_setting('t.open')::uuid and user_id = '3e000001-0000-4000-8000-000000003e00'::uuid),
  'member', 'alice stays as a regular member');
select is((select string_agg(status, ',' order by status) from public.community_ownership_transfers
   where community_id = current_setting('t.open')::uuid and to_user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  'accepted,declined', 'the transfer is accepted');
select is((select count(*) from public.community_invitations where status = 'pending'
   and community_id = current_setting('t.open')::uuid),
  100::bigint, 'the new owner sees the pending invitations');
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000005-0000-4000-8000-000000003e00'::uuid)$$,
  'P0001', 'not_owner', 'the previous owner can no longer invite');

-- Accept with leave (to a non-member who also has an invitation)
select set_config('request.jwt.claims',
  '{"sub":"3e000002-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.withdraw_community_invitation(current_setting('t.open')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'the new owner can withdraw an older invitation');
select lives_ok(
  $$select public.invite_to_community(current_setting('t.open')::uuid, '3e000005-0000-4000-8000-000000003e00'::uuid)$$,
  'bob invites erin');
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000005-0000-4000-8000-000000003e00'::uuid, true)$$,
  'bob offers erin the community and will leave');
select set_config('request.jwt.claims',
  '{"sub":"3e000005-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'erin accepts');
select is((select owner_id from public.communities where id = current_setting('t.open')::uuid),
  '3e000005-0000-4000-8000-000000003e00'::uuid, 'erin is the owner');
select is((select status from public.community_members
   where community_id = current_setting('t.open')::uuid and user_id = '3e000005-0000-4000-8000-000000003e00'::uuid),
  'member', 'a non-member new owner gets a member row');
select is((select status from public.community_members
   where community_id = current_setting('t.open')::uuid and user_id = '3e000002-0000-4000-8000-000000003e00'::uuid),
  null, 'bob has left');
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.open')::uuid and invitee_id = '3e000005-0000-4000-8000-000000003e00'::uuid),
  'accepted', 'her own invitation is closed');

-- An outdated transfer (the owner was changed outside the functions)
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.open')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid, false)$$,
  'erin offers carol the community');
reset role;
update public.communities set owner_id = '3e000001-0000-4000-8000-000000003e00'::uuid where id = current_setting('t.open')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"3e000003-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select throws_ok(
  $$select public.respond_to_ownership_transfer(current_setting('t.open')::uuid, true)$$,
  'P0001', 'transfer_outdated', 'a transfer from a previous owner cannot be accepted');
reset role;
update public.communities set owner_id = '3e000005-0000-4000-8000-000000003e00'::uuid where id = current_setting('t.open')::uuid;
set local role authenticated;

-- Account deletion helper closes what is addressed to the person (carol)
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select set_config('t.third', public.create_community('Zq3 Third Club', null, 'open')::text, true);
select lives_ok(
  $$select public.invite_to_community(current_setting('t.third')::uuid, '3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites carol to a third community');
set local role service_role;
select lives_ok(
  $$select public.release_user_communities('3e000003-0000-4000-8000-000000003e00'::uuid)$$,
  'the helper runs for carol');
reset role;
select is((select string_agg(status, ',' order by status) from public.community_invitations
   where community_id = current_setting('t.third')::uuid and invitee_id = '3e000003-0000-4000-8000-000000003e00'::uuid),
  'withdrawn', 'her pending invitation is closed');
select is((select string_agg(status, ',' order by status) from public.community_ownership_transfers
   where community_id = current_setting('t.open')::uuid and to_user_id = '3e000003-0000-4000-8000-000000003e00'::uuid),
  'withdrawn', 'her pending transfer is closed');

-- Deleting a community removes its invitations, transfers and notifications
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"3e000001-0000-4000-8000-000000003e00","role":"authenticated"}', true);
select lives_ok(
  $$select public.invite_to_community(current_setting('t.third')::uuid, '3e000004-0000-4000-8000-000000003e00'::uuid)$$,
  'alice invites dave');
select lives_ok(
  $$select public.start_ownership_transfer(current_setting('t.third')::uuid, '3e000002-0000-4000-8000-000000003e00'::uuid, true)$$,
  'alice starts a transfer');
select lives_ok(
  $$select public.delete_community(current_setting('t.third')::uuid)$$,
  'alice deletes the community');
reset role;
select is((select count(*) from public.community_invitations where community_id = current_setting('t.third')::uuid),
  0::bigint, 'no community_invitations rows are left');
select is((select count(*) from public.community_ownership_transfers where community_id = current_setting('t.third')::uuid),
  0::bigint, 'no community_ownership_transfers rows are left');
select is((select count(*) from public.notifications where community_id = current_setting('t.third')::uuid),
  0::bigint, 'no notifications rows are left');

select * from finish();
rollback;
