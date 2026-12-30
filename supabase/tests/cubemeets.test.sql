begin;

select plan(70);

-- Two people (profiles have no link to auth.users, so plain inserts are enough).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_t', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_t', 'Bob', 'test');

-- Structure and permissions (as the test owner)
select is(
  (select relrowsecurity from pg_class where oid = 'public.cubemeets'::regclass),
  true, 'RLS is on for cubemeets');
select is(
  has_function_privilege('anon',
    'public.save_cubemeet(uuid,boolean,smallint,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid)',
    'execute'),
  false, 'anon cannot execute save_cubemeet');
select is(
  has_function_privilege('authenticated',
    'public.save_cubemeet(uuid,boolean,smallint,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid)',
    'execute'),
  true, 'authenticated can execute save_cubemeet');
select is(
  has_function_privilege('anon', 'public.delete_cubemeet_draft(uuid)', 'execute'),
  false, 'anon cannot execute delete_cubemeet_draft');
select is(
  has_function_privilege('authenticated', 'public.delete_cubemeet_draft(uuid)', 'execute'),
  true, 'authenticated can execute delete_cubemeet_draft');
select is(
  has_function_privilege('authenticated', 'public.cubemeets_before_write()', 'execute'),
  false, 'authenticated cannot execute the trigger function');
select is(
  has_table_privilege('authenticated', 'public.cubemeets', 'select'),
  true, 'authenticated can select from cubemeets');
select is(
  has_table_privilege('authenticated', 'public.cubemeets', 'insert'),
  false, 'authenticated cannot insert into cubemeets directly');
select is(
  has_table_privilege('authenticated', 'public.cubemeets', 'update'),
  false, 'authenticated cannot update cubemeets directly');
select is(
  has_table_privilege('authenticated', 'public.cubemeets', 'delete'),
  false, 'authenticated cannot delete from cubemeets directly');
select is(
  has_table_privilege('anon', 'public.cubemeets', 'select'),
  false, 'anon cannot select from cubemeets');

-- Signed out (anon)
set local role anon;
select throws_ok($$select count(*) from public.cubemeets$$, '42501', null,
  'anon cannot read cubemeets');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Anon', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  '42501', null, 'anon cannot save a cubemeet');

-- Bob creates a community (Alice must not be able to attach a Cubemeet to it)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Bob Club', null, 'open')$$,
  'bob creates a community');

-- Alice saves drafts
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Alice Club', null, 'open')$$,
  'alice creates a community');

select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, '', null, 'none', null, null, null, null, null, null, null, null, null, 'Asia/Manila', null)$$,
  'alice saves a draft with no name');
select is((select count(*) from public.cubemeets where name = ''), 1::bigint,
  'the unnamed draft exists');

select lives_ok(
  $$select public.save_cubemeet(null, false, 2::smallint, 'Spring Open', 'A test', 'physical', 'Hall', 'Street 1', 'Floor 2', 'Zoom', 'https://zoom.example', '2027-04-12', '10:00', '2027-04-12', '18:00', 'Asia/Manila', null)$$,
  'alice saves a physical draft with dates');
select is((select status from public.cubemeets where name = 'Spring Open'), 'draft',
  'a saved Cubemeet is a draft');
select is((select draft_step from public.cubemeets where name = 'Spring Open'), 2::smallint,
  'the draft step is stored');
select is((select venue from public.cubemeets where name = 'Spring Open'), 'Hall',
  'the venue is stored');
select is((select platform from public.cubemeets where name = 'Spring Open'), null,
  'online fields are cleared on a physical Cubemeet');
select is((select starts_at from public.cubemeets where name = 'Spring Open'),
  '2027-04-12 02:00:00+00'::timestamptz, 'starts_at is 10:00 in Manila as UTC');
select is((select ends_at from public.cubemeets where name = 'Spring Open'),
  '2027-04-12 10:00:00+00'::timestamptz, 'ends_at is 18:00 in Manila as UTC');
select is((select published_at from public.cubemeets where name = 'Spring Open'), null,
  'a draft has no published_at');

select lives_ok(
  $$select public.save_cubemeet((select id from public.cubemeets where name = 'Spring Open'), false, 3::smallint, 'Spring Open 2', 'A test', 'physical', 'Hall', 'Street 1', 'Floor 2', null, null, '2027-04-12', '10:00', '2027-04-12', '18:00', 'Asia/Manila', null)$$,
  'alice saves the same draft again');
select is((select draft_step from public.cubemeets where name = 'Spring Open 2'), 3::smallint,
  'the second save updated the step');
select is((select count(*) from public.cubemeets), 2::bigint,
  'saving again updates the same row');

select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Date Only', null, 'none', null, null, null, null, null, '2027-05-01', null, null, null, 'UTC', null)$$,
  'a date without a time is allowed');
select is((select starts_at from public.cubemeets where name = 'Date Only'), null,
  'no UTC moment without a time');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Time Only', null, 'none', null, null, null, null, null, null, '09:00', null, null, 'UTC', null)$$,
  'a time without a date is allowed');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Online One', null, 'online', 'Ignored', null, null, 'Zoom', 'https://zoom.example/j/1', null, null, null, null, 'UTC', null)$$,
  'alice saves an online draft');
select is((select venue from public.cubemeets where name = 'Online One'), null,
  'physical fields are cleared on an online Cubemeet');
select is((select link from public.cubemeets where name = 'Online One'),
  'https://zoom.example/j/1', 'the meeting link is stored');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, '  Padded  ', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft with spaces around the name');
select is((select count(*) from public.cubemeets where name = 'Padded'), 1::bigint,
  'the name is trimmed');

-- Rules that refuse a save
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bad Dates', null, 'none', null, null, null, null, null, '2027-05-02', null, '2027-05-01', null, 'UTC', null)$$,
  '23514', null, 'an end date before the start date is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bad Times', null, 'none', null, null, null, null, null, '2027-05-01', '10:00', '2027-05-01', '10:00', 'UTC', null)$$,
  '23514', null, 'an end time that is not after the start time is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bad Zone', null, 'none', null, null, null, null, null, null, null, null, null, 'Mars/Phobos', null)$$,
  'P0001', 'invalid_time_zone', 'an unknown time zone is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, repeat('x', 101), null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  '23514', null, 'a 101 character name is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Long Text', repeat('d', 501), 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  '23514', null, 'a 501 character description is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bad Link', null, 'online', null, null, null, 'Zoom', 'http://zoom.example', null, null, null, null, 'UTC', null)$$,
  '23514', null, 'a link that does not start with https is refused');
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bad Community', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', (select id from public.communities where name = 'Bob Club'))$$,
  'P0001', 'not_community_owner', 'a community owned by someone else is refused');

-- Publishing
select throws_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, '   ', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'name_required', 'publishing without a name is refused');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Live One', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a new Cubemeet with only a name');
select is((select status from public.cubemeets where name = 'Live One'), 'upcoming',
  'a published Cubemeet is Upcoming');
select ok((select published_at is not null from public.cubemeets where name = 'Live One'),
  'a published Cubemeet has published_at');
select lives_ok(
  $$select public.save_cubemeet((select id from public.cubemeets where name = 'Padded'), true, 0::smallint, 'Padded', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes an existing draft');
select is((select status from public.cubemeets where name = 'Padded'), 'upcoming',
  'the draft is now Upcoming');
select throws_ok(
  $$select public.save_cubemeet((select id from public.cubemeets where name = 'Padded'), false, 0::smallint, 'Padded', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'draft_not_found', 'a published Cubemeet cannot be saved as a draft again');

-- Community
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'In Alice Club', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', (select id from public.communities where name = 'Alice Club'))$$,
  'alice attaches a Cubemeet to her own community');
select is((select community_id from public.cubemeets where name = 'In Alice Club'),
  (select id from public.communities where name = 'Alice Club'),
  'the community is stored');

-- Deleting drafts, and remembering ids for Bob's attempts
select set_config('test.alice_draft',
  (select id::text from public.cubemeets where name = 'Date Only'), true);
select set_config('test.live_one',
  (select id::text from public.cubemeets where name = 'Live One'), true);

select lives_ok(
  $$select public.delete_cubemeet_draft((select id from public.cubemeets where name = 'Time Only'))$$,
  'alice deletes her own draft');
select is((select count(*) from public.cubemeets where name = 'Time Only'), 0::bigint,
  'the deleted draft is gone');
select throws_ok(
  $$select public.delete_cubemeet_draft('00000000-0000-0000-0000-000000000000')$$,
  'P0001', 'draft_not_found', 'deleting a draft that does not exist is refused');
select throws_ok(
  $$select public.delete_cubemeet_draft((select id from public.cubemeets where name = 'Live One'))$$,
  'P0001', 'draft_not_found', 'a published Cubemeet cannot be deleted as a draft');

-- Bob (another signed-in user)
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*) from public.cubemeets where name = 'Live One'), 1::bigint,
  'bob can read a published Cubemeet');
select is((select count(*) from public.cubemeets where status = 'draft'), 0::bigint,
  'bob cannot read alice drafts');
select throws_ok($$update public.cubemeets set name = 'Hacked'$$, '42501', null,
  'bob cannot update cubemeets directly');
select throws_ok(
  $$insert into public.cubemeets (creator_id, name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Direct')$$,
  '42501', null, 'bob cannot insert into cubemeets directly');
select throws_ok($$delete from public.cubemeets$$, '42501', null,
  'bob cannot delete from cubemeets directly');
select throws_ok(
  $$select public.save_cubemeet(current_setting('test.alice_draft')::uuid, false, 0::smallint, 'Stolen', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'draft_not_found', 'bob cannot save alice draft');
select throws_ok(
  $$select public.delete_cubemeet_draft(current_setting('test.alice_draft')::uuid)$$,
  'P0001', 'draft_not_found', 'bob cannot delete alice draft');
select throws_ok(
  $$select public.delete_cubemeet_draft(current_setting('test.live_one')::uuid)$$,
  'P0001', 'draft_not_found', 'bob cannot delete a published Cubemeet');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Bob Draft', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'bob saves his own draft');
select lives_ok(
  $$select public.delete_cubemeet_draft((select id from public.cubemeets where name = 'Bob Draft'))$$,
  'bob deletes his own draft');
select is((select count(*) from public.cubemeets where name = 'Bob Draft'), 0::bigint,
  'bob draft is gone');

-- A signed-in token without a profile
select set_config('request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select throws_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Ghost', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'P0001', 'not_signed_in', 'a user without a profile cannot save');

-- Deleting a community deletes its unfinished Cubemeets (delete_community.test.sql has the rest)
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.delete_community((select id from public.communities where name = 'Alice Club'))$$,
  'alice deletes her community');
select is((select count(*) from public.cubemeets where name = 'In Alice Club'), 0::bigint,
  'deleting a community deletes its unfinished Cubemeets');

select * from finish();
rollback;
