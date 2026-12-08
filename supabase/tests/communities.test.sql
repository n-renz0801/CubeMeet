begin;

select plan(80);

-- Four people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_t', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_t', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_t', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_t', 'Dave', 'test');

-- Structure and function permissions (as the test owner)
select is(
  (select relrowsecurity from pg_class where oid = 'public.communities'::regclass),
  true, 'RLS is on for communities');
select is(
  (select relrowsecurity from pg_class where oid = 'public.community_members'::regclass),
  true, 'RLS is on for community_members');
select is(
  (select count(*) from unnest(array[
    'public.create_community(text,text,text)', 'public.update_community(uuid,text,text,text)',
    'public.join_community(uuid)', 'public.cancel_join_request(uuid)',
    'public.respond_to_join_request(uuid,uuid,boolean)', 'public.leave_community(uuid)',
    'public.remove_community_member(uuid,uuid)', 'public.delete_community(uuid)',
    'public.release_user_communities(uuid)']) as s
   where has_function_privilege('anon', s, 'execute')),
  0::bigint, 'anon cannot execute any community function');
select is(
  (select count(*) from unnest(array[
    'public.create_community(text,text,text)', 'public.update_community(uuid,text,text,text)',
    'public.join_community(uuid)', 'public.cancel_join_request(uuid)',
    'public.respond_to_join_request(uuid,uuid,boolean)', 'public.leave_community(uuid)',
    'public.remove_community_member(uuid,uuid)', 'public.delete_community(uuid)']) as s
   where has_function_privilege('authenticated', s, 'execute')),
  8::bigint, 'authenticated can execute the eight member functions');
select is(
  has_function_privilege('authenticated', 'public.release_user_communities(uuid)', 'execute'),
  false, 'authenticated cannot execute the account deletion helper');
select is(
  has_function_privilege('service_role', 'public.release_user_communities(uuid)', 'execute'),
  true, 'service_role can execute the account deletion helper');

-- Signed out (anon)
set local role anon;
select throws_ok($$select count(*) from public.communities$$, '42501', null,
  'anon cannot read communities');
select throws_ok($$select count(*) from public.community_members$$, '42501', null,
  'anon cannot read community_members');
select throws_ok($$select public.create_community('Anon Club', null, 'open')$$, '42501', null,
  'anon cannot create a community');

-- Alice creates communities
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select lives_ok($$select public.create_community('Open Club', 'A club for everyone', 'open')$$,
  'alice creates an open community');
select is(
  (select owner_id from public.communities where name = 'Open Club'),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'the creator is the owner');
select is(
  (select status from public.community_members
   where community_id = (select id from public.communities where name = 'Open Club')
     and user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'member', 'the owner also has a member row');
select lives_ok($$select public.create_community('Approval Club', null, 'approval')$$,
  'alice creates an approval community');
select lives_ok($$select public.create_community('  Spaced   Out  ', '   ', 'open')$$,
  'alice creates a community with extra spaces');
select is(
  (select name from public.communities where lower(name) = 'spaced out'),
  'Spaced Out', 'extra spaces are trimmed and collapsed');
select is(
  (select description from public.communities where name = 'Spaced Out'),
  null, 'a blank description is stored as null');
select lives_ok($$select public.create_community('Cubos de Peña', null, 'open')$$,
  'a Spanish name with an accented letter is allowed');
select lives_ok($$select public.create_community('Кубики', null, 'open')$$,
  'a Cyrillic name is allowed');
select is((select count(*) from public.communities), 5::bigint, 'five communities exist');

-- Name and field rules
select throws_ok($$select public.create_community('open club', null, 'open')$$, 'P0001',
  'name_taken', 'a name that differs only in case is refused');
select throws_ok($$select public.create_community('ab', null, 'open')$$, '23514', null,
  'a 2 character name is refused');
select throws_ok($$select public.create_community(repeat('x', 51), null, 'open')$$, '23514', null,
  'a 51 character name is refused');
select lives_ok($$select public.create_community(repeat('y', 50), null, 'open')$$,
  'a 50 character name is allowed');
select throws_ok($$select public.create_community('<script>', null, 'open')$$, '23514', null,
  'a name with disallowed characters is refused');
select throws_ok($$select public.create_community('Nope', repeat('d', 301), 'open')$$, '23514',
  null, 'a 301 character description is refused');
select throws_ok($$select public.create_community('Secret Club', null, 'secret')$$, '23514', null,
  'an unknown membership type is refused');

-- Direct writes are not possible for a logged-in user (Bob)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok($$insert into public.communities (owner_id, name)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Direct Club')$$, '42501', null,
  'no direct insert into communities');
select throws_ok($$update public.communities set name = 'Hacked Name'$$, '42501', null,
  'no direct update of communities');
select throws_ok($$delete from public.communities$$, '42501', null,
  'no direct delete from communities');
select throws_ok($$insert into public.community_members (community_id, user_id, status)
  values (gen_random_uuid(), 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'member')$$, '42501', null,
  'no direct insert into community_members');
select throws_ok($$update public.community_members set status = 'member'$$, '42501', null,
  'no direct update of community_members');
select throws_ok($$delete from public.community_members$$, '42501', null,
  'no direct delete from community_members');
select throws_ok($$select public.release_user_communities('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', null, 'a logged-in user cannot run the account deletion helper');

-- Joining (Bob)
select is(
  public.join_community((select id from public.communities where name = 'Open Club')),
  'member', 'joining an open community makes Bob a member');
select throws_ok(
  $$select public.join_community((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'already_member', 'joining twice is refused');
select is(
  public.join_community((select id from public.communities where name = 'Approval Club')),
  'pending', 'joining an approval community makes a pending request');
select throws_ok(
  $$select public.join_community((select id from public.communities where name = 'Approval Club'))$$,
  'P0001', 'already_requested', 'a second request is refused');
select throws_ok($$select public.join_community(gen_random_uuid())$$, 'P0001',
  'community_not_found', 'joining a community that does not exist is refused');

-- Any logged-in user sees members and pending requests (Carol)
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.community_members
   where community_id = (select id from public.communities where name = 'Approval Club')
     and status = 'pending'),
  1::bigint, 'another user can see the pending request');
select throws_ok(
  $$select public.respond_to_join_request(
    (select id from public.communities where name = 'Approval Club'),
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true)$$,
  'P0001', 'not_owner', 'a non-owner cannot approve a request');
select throws_ok(
  $$select public.update_community(
    (select id from public.communities where name = 'Open Club'), 'Open Club', null, 'approval')$$,
  'P0001', 'not_owner', 'a non-owner cannot change settings');
select throws_ok(
  $$select public.delete_community((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'not_owner', 'a non-owner cannot delete a community');
select throws_ok(
  $$select public.remove_community_member(
    (select id from public.communities where name = 'Open Club'),
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'not_owner', 'a non-owner cannot remove a member');

-- Cancelling a request (Bob), then asking again; Carol asks too
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.cancel_join_request((select id from public.communities where name = 'Approval Club'))$$,
  'Bob cancels his request');
select throws_ok(
  $$select public.cancel_join_request((select id from public.communities where name = 'Approval Club'))$$,
  'P0001', 'no_pending_request', 'cancelling twice is refused');
select throws_ok(
  $$select public.cancel_join_request((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'no_pending_request', 'a member cannot use cancel to leave');
select is(
  public.join_community((select id from public.communities where name = 'Approval Club')),
  'pending', 'Bob asks again');
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  public.join_community((select id from public.communities where name = 'Approval Club')),
  'pending', 'Carol asks to join');

-- Approve and decline (Alice)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.respond_to_join_request(
    (select id from public.communities where name = 'Approval Club'),
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true)$$,
  'Alice approves Bob');
select is(
  (select status from public.community_members
   where community_id = (select id from public.communities where name = 'Approval Club')
     and user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'member', 'Bob is now a member');
select lives_ok(
  $$select public.respond_to_join_request(
    (select id from public.communities where name = 'Approval Club'),
    'cccccccc-cccc-cccc-cccc-cccccccccccc', false)$$,
  'Alice declines Carol');
select is(
  (select count(*) from public.community_members
   where community_id = (select id from public.communities where name = 'Approval Club')
     and user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  0::bigint, 'Carol has no row after being declined');
select throws_ok(
  $$select public.respond_to_join_request(
    (select id from public.communities where name = 'Approval Club'),
    'cccccccc-cccc-cccc-cccc-cccccccccccc', true)$$,
  'P0001', 'no_pending_request', 'there is nothing left to approve');
select throws_ok(
  $$select public.respond_to_join_request(
    (select id from public.communities where name = 'Approval Club'),
    'dddddddd-dddd-dddd-dddd-dddddddddddd', null)$$,
  'P0001', 'invalid_argument', 'a missing approve flag is refused');

-- Removing members (Alice)
select throws_ok(
  $$select public.remove_community_member(
    (select id from public.communities where name = 'Approval Club'),
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cannot_remove_owner', 'the owner cannot be removed');
select throws_ok(
  $$select public.remove_community_member(
    (select id from public.communities where name = 'Approval Club'),
    'dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'P0001', 'not_a_member', 'removing someone who is not a member is refused');
select lives_ok(
  $$select public.remove_community_member(
    (select id from public.communities where name = 'Approval Club'),
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'Alice removes Bob');
select is(
  (select count(*) from public.community_members
   where community_id = (select id from public.communities where name = 'Approval Club')),
  1::bigint, 'only the owner is left in Approval Club');

-- Switching to open approves pending requests (Bob and Carol ask, Alice switches)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  public.join_community((select id from public.communities where name = 'Approval Club')),
  'pending', 'Bob asks to join again');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.update_community(
    (select id from public.communities where name = 'Approval Club'),
    'Approval Club', 'Now open', 'open')$$,
  'Alice switches Approval Club to open');
select is(
  (select status from public.community_members
   where community_id = (select id from public.communities where name = 'Approval Club')
     and user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'member', 'the pending request became a member');
select is(
  (select membership_type from public.communities where name = 'Approval Club'),
  'open', 'the membership type changed');
select is(
  (select description from public.communities where name = 'Approval Club'),
  'Now open', 'the description changed');

-- Renaming
select throws_ok(
  $$select public.update_community(
    (select id from public.communities where name = 'Spaced Out'), 'OPEN CLUB', null, 'open')$$,
  'P0001', 'name_taken', 'renaming to another community''s name is refused');
select lives_ok(
  $$select public.update_community(
    (select id from public.communities where name = 'Spaced Out'), 'SPACED OUT', null, 'open')$$,
  'a community can change the case of its own name');
select throws_ok(
  $$select public.update_community(gen_random_uuid(), 'Whatever', null, 'open')$$,
  'P0001', 'community_not_found', 'updating a community that does not exist is refused');

-- Leaving
select throws_ok(
  $$select public.leave_community((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'owner_cannot_leave', 'the owner cannot leave');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$select public.leave_community((select id from public.communities where name = 'Open Club'))$$,
  'Bob leaves Open Club');
select throws_ok(
  $$select public.leave_community((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'not_a_member', 'leaving twice is refused');

-- Signed in with no user
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.create_community('No User Club', null, 'open')$$, 'P0001',
  'not_signed_in', 'no user means no community');
select throws_ok(
  $$select public.join_community((select id from public.communities where name = 'Open Club'))$$,
  'P0001', 'not_signed_in', 'no user means no joining');

-- Deleting a community (Alice)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.delete_community((select id from public.communities where name = 'Approval Club'))$$,
  'Alice deletes Approval Club');
select is((select count(*) from public.communities where name = 'Approval Club'), 0::bigint,
  'the community is gone');
select is(
  (select count(*) from public.community_members m
   where not exists (select 1 from public.communities c where c.id = m.community_id)),
  0::bigint, 'no member rows are left behind');

-- Account deletion helper (service_role)
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is(
  public.join_community((select id from public.communities where name = 'Open Club')),
  'member', 'Dave joins Open Club');
select is(
  public.join_community((select id from public.communities where name = 'Cubos de Peña')),
  'member', 'Dave joins Cubos de Peña');
set local role service_role;
select throws_ok(
  $$select public.release_user_communities('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'owns_community', 'the helper refuses while the person owns a community');
select lives_ok(
  $$select public.release_user_communities('dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'the helper removes a non-owner''s memberships');
reset role;
select is(
  (select count(*) from public.community_members
   where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0::bigint, 'Dave has no membership rows left');
select is(
  (select count(*) from public.community_members
   where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  5::bigint, 'the refused call changed nothing for Alice');

select * from finish();
rollback;
