begin;

select plan(36);

-- Two people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_u', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_u', 'Bob', 'test');

-- Permissions (as the test owner)
select is(
  has_function_privilege('anon',
    'public.update_cubemeet(uuid,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid,text,boolean)',
    'execute'),
  false, 'anon cannot execute update_cubemeet');
select is(
  has_function_privilege('authenticated',
    'public.update_cubemeet(uuid,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid,text,boolean)',
    'execute'),
  true, 'authenticated can execute update_cubemeet');

-- Signed out (anon)
set local role anon;
select throws_ok(
  $$select public.update_cubemeet('00000000-0000-0000-0000-000000000000', 'Anon', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  '42501', null, 'anon cannot update a cubemeet');

-- Bob creates a community (Alice must not be able to move a Cubemeet into it)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Bob Club', null, 'open')$$,
  'bob creates a community');

-- Alice creates her community, publishes three Cubemeets and saves one draft
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Alice Club', null, 'open')$$,
  'alice creates a community');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Edit Me', 'Old description', 'physical', 'Hall', 'Street 1', 'Floor 2', null, null, '2027-04-12', '10:00', '2027-04-12', '18:00', 'Asia/Manila', null)$$,
  'alice publishes a Cubemeet to edit');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Ongoing One', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a second Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Concluded One', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a third Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Still Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft');

-- Remember the ids and the first publish time
select set_config('test.edit_me',
  (select id::text from public.cubemeets where name = 'Edit Me'), true);
select set_config('test.ongoing_one',
  (select id::text from public.cubemeets where name = 'Ongoing One'), true);
select set_config('test.concluded_one',
  (select id::text from public.cubemeets where name = 'Concluded One'), true);
select set_config('test.still_draft',
  (select id::text from public.cubemeets where name = 'Still Draft'), true);
select set_config('test.published_at',
  (select published_at::text from public.cubemeets where name = 'Edit Me'), true);

-- Only the database owner can move a Cubemeet to Ongoing or Concluded (nothing in the app does yet)
reset role;
update public.cubemeets set status = 'ongoing' where name = 'Ongoing One';
update public.cubemeets set status = 'concluded' where name = 'Concluded One';
set local role authenticated;

-- Editing an Upcoming Cubemeet (alice)
select lives_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, '  Edited  ', '   ', 'online', 'Ignored', null, null, 'Zoom', 'https://zoom.example/j/2', '2027-06-01', '09:00', '2027-06-01', '17:00', 'Asia/Manila', null)$$,
  'alice edits her Upcoming Cubemeet');
select is((select name from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  'Edited', 'the name is trimmed and stored');
select is(
  (select description from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  null, 'a blank description is cleared');
select is((select status from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  'upcoming', 'the status does not change');
select is(
  (select published_at::text from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  current_setting('test.published_at'), 'published_at does not change');
select is((select venue from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  null, 'physical fields are cleared on an online Cubemeet');
select is((select link from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  'https://zoom.example/j/2', 'the meeting link is stored');
select is(
  (select starts_at from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  '2027-06-01 01:00:00+00'::timestamptz, 'starts_at is 09:00 in Manila as UTC');

-- Editing an Ongoing Cubemeet, and the ones that cannot be edited
select lives_ok(
  $$select public.update_cubemeet(current_setting('test.ongoing_one')::uuid, 'Ongoing Edited', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice edits her Ongoing Cubemeet');
select is(
  (select status from public.cubemeets where id = current_setting('test.ongoing_one')::uuid),
  'ongoing', 'an Ongoing Cubemeet stays Ongoing');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.concluded_one')::uuid, 'Nope', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'a Concluded Cubemeet cannot be edited');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.still_draft')::uuid, 'Nope', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'a draft cannot be edited here');
select throws_ok(
  $$select public.update_cubemeet('00000000-0000-0000-0000-000000000000', 'Nope', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'a Cubemeet that does not exist cannot be edited');

-- Rules that refuse an edit
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, '   ', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'name_required', 'an empty name is refused');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Bad Dates', null, 'none', null, null, null, null, null, '2027-05-02', null, '2027-05-01', null, 'UTC', null)$$,
  '23514', null, 'an end date before the start date is refused');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Bad Zone', null, 'none', null, null, null, null, null, null, null, null, null, 'Mars/Phobos', null)$$,
  'P0001', 'invalid_time_zone', 'an unknown time zone is refused');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Bad Link', null, 'online', null, null, null, 'Zoom', 'http://zoom.example', null, null, null, null, 'UTC', null)$$,
  '23514', null, 'a link that does not start with https is refused');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, repeat('x', 101), null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  '23514', null, 'a 101 character name is refused');

-- Community
select lives_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Edited', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', (select id from public.communities where name = 'Alice Club'))$$,
  'alice moves the Cubemeet into her own community');
select is(
  (select community_id from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  (select id from public.communities where name = 'Alice Club'), 'the community is stored');
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Edited', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', (select id from public.communities where name = 'Bob Club'))$$,
  'P0001', 'not_community_owner', 'a community owned by someone else is refused');

-- A Cubemeet may keep a community the person no longer owns (simulated by the test owner)
reset role;
update public.cubemeets
set community_id = (select id from public.communities where name = 'Bob Club')
where id = current_setting('test.edit_me')::uuid;
set local role authenticated;

select lives_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Edited Again', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', (select id from public.communities where name = 'Bob Club'))$$,
  'alice can keep the current community even if she does not own it');
select is(
  (select community_id from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  (select id from public.communities where name = 'Bob Club'), 'the kept community is unchanged');
select lives_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Edited Again', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice makes the Cubemeet Independent');
select is(
  (select community_id from public.cubemeets where id = current_setting('test.edit_me')::uuid),
  null, 'Independent clears the community');

-- Bob cannot edit alice's Cubemeet
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Stolen', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'cubemeet_not_found', 'bob cannot edit alice Cubemeet');

-- A signed-in token without a profile
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.update_cubemeet(current_setting('test.edit_me')::uuid, 'Ghost', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'not_signed_in', 'a user without a profile cannot edit');

select * from finish();
rollback;
