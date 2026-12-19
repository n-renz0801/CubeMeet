begin;

select plan(51);

-- Four people (profiles have no link to auth.users, so plain inserts are enough). Dave is deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_o', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_o', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_o', 'Carol', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_o', 'Dave', 'test', now());

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.appoint_organizer(uuid, uuid)', 'execute'),
  false, 'anon cannot execute appoint_organizer');
select is(has_function_privilege('authenticated', 'public.appoint_organizer(uuid, uuid)', 'execute'),
  true, 'authenticated can execute appoint_organizer');
select is(has_function_privilege('anon', 'public.remove_organizer(uuid, uuid)', 'execute'),
  false, 'anon cannot execute remove_organizer');
select is(has_function_privilege('authenticated', 'public.remove_organizer(uuid, uuid)', 'execute'),
  true, 'authenticated can execute remove_organizer');
select is(
  has_function_privilege('authenticated', 'public.cubemeets_add_creator_organizer()', 'execute'),
  false, 'authenticated cannot execute the creator-row trigger function');
select is(has_table_privilege('anon', 'public.cubemeet_organizers', 'select'),
  false, 'anon cannot read the organizers table');
select is(has_table_privilege('authenticated', 'public.cubemeet_organizers', 'insert'),
  false, 'authenticated cannot insert into the organizers table');
select is(has_table_privilege('authenticated', 'public.cubemeet_organizers', 'delete'),
  false, 'authenticated cannot delete from the organizers table');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.appoint_organizer('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', null, 'anon cannot appoint an organizer');

-- Alice publishes one Cubemeet and saves one draft
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Org Test Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Org Test Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Org Test Meet'), true);
select set_config('test.draft',
  (select id::text from public.cubemeets where name = 'Org Test Draft'), true);

-- The creator has a row, also on a draft
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.meet')::uuid
      and profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint, 'the creator has an organizer row on a published Cubemeet');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.draft')::uuid),
  1::bigint, 'the creator has an organizer row on a draft');

-- Appoint (alice)
select lives_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice appoints bob');
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.meet')::uuid),
  2::bigint, 'the Cubemeet now has two organizers');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'already_organizer', 'bob cannot be appointed twice');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'already_organizer', 'the creator cannot be appointed');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, '99999999-9999-9999-9999-999999999999')$$,
  'P0001', 'user_not_found', 'an unknown person cannot be appointed');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'P0001', 'user_not_found', 'a deleted profile cannot be appointed');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.draft')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'cubemeet_not_found', 'organizers cannot be appointed on a draft');
select throws_ok(
  $$select public.appoint_organizer('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist has no organizers to appoint');

-- Bob (organizer)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.meet')::uuid),
  2::bigint, 'bob can read the organizers of a published Cubemeet');
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.draft')::uuid),
  0::bigint, 'bob cannot read the organizers of alice draft');
select is(
  (select count(*) from public.notifications
    where type = 'organizer_appointed' and cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'bob got one organizer_appointed notification');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'cubemeet_not_found', 'an organizer cannot appoint');
select throws_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cubemeet_not_found', 'an organizer cannot remove');
select lives_ok(
  $$select public.update_cubemeet(current_setting('test.meet')::uuid, 'Renamed By Bob', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'bob edits the Cubemeet');
select is((select name from public.cubemeets where id = current_setting('test.meet')::uuid),
  'Renamed By Bob', 'the edit by bob is saved');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.meet')::uuid, 'Renamed By Bob', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', '11111111-1111-1111-1111-111111111111')$$,
  'P0001', 'not_community_owner', 'an organizer cannot change the community');
select lives_ok(
  $$select public.start_cubemeet(current_setting('test.meet')::uuid)$$,
  'bob starts the Cubemeet');
select is((select status from public.cubemeets where id = current_setting('test.meet')::uuid),
  'ongoing', 'the started Cubemeet is Ongoing');
select throws_ok(
  $$select public.conclude_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'an organizer cannot conclude');
select throws_ok(
  $$select public.delete_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'an organizer cannot delete');

-- Carol (not an organizer)
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.meet')::uuid),
  2::bigint, 'carol can read the organizers of a published Cubemeet');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.meet')::uuid, 'Carol Was Here', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'carol cannot edit');
select throws_ok(
  $$select public.start_cubemeet(current_setting('test.meet')::uuid)$$,
  'P0001', 'cubemeet_not_found', 'carol cannot start');

-- Remove (alice)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'cannot_remove_creator', 'the creator cannot be removed');
select throws_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'not_organizer', 'someone who is not an organizer cannot be removed');
select lives_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'alice removes bob');
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.meet')::uuid),
  1::bigint, 'only the creator is left');
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.meet')::uuid, 'Bob Again', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'bob can no longer edit after removal');

-- Concluded: no more changes
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.conclude_cubemeet(current_setting('test.meet')::uuid)$$,
  'alice concludes the Cubemeet');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'invalid_status', 'no one can be appointed on a Concluded Cubemeet');
select throws_ok(
  $$select public.remove_organizer(current_setting('test.meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'invalid_status', 'no one can be removed on a Concluded Cubemeet');

-- The cap of 50 (creator included) and the cascade on delete
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Org Cap Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet for the cap test');
select set_config('test.cap_meet',
  (select id::text from public.cubemeets where name = 'Org Cap Meet'), true);

reset role;
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('00000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid,
  'orgcap_' || g, 'Cap ' || g, 'test'
from generate_series(1, 48) g;
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
select current_setting('test.cap_meet')::uuid,
  ('00000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid,
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
from generate_series(1, 48) g;
set local role authenticated;

select lives_ok(
  $$select public.appoint_organizer(current_setting('test.cap_meet')::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'the 50th organizer can be appointed');
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.cap_meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'organizer_limit_reached', 'the 51st organizer is refused');
select lives_ok(
  $$select public.delete_cubemeet(current_setting('test.cap_meet')::uuid)$$,
  'alice deletes the Cubemeet');

reset role;
select is(
  (select count(*) from public.cubemeet_organizers where cubemeet_id = current_setting('test.cap_meet')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its organizer rows');
select is(
  (select count(*) from public.notifications where cubemeet_id = current_setting('test.cap_meet')::uuid),
  0::bigint, 'deleting a Cubemeet deletes its notifications');
set local role authenticated;

-- A signed-in token without a profile
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.appoint_organizer(current_setting('test.meet')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'P0001', 'not_signed_in', 'a user without a profile cannot appoint');

select * from finish();
rollback;
