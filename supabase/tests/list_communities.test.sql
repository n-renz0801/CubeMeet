begin;

select plan(35);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_t', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_t', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_t', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_t', 'Dave', 'test');

-- Permissions (as the test owner)
select is(has_function_privilege('anon', 'public.list_communities(text)', 'execute'),
  false, 'anon cannot execute list_communities');
select is(has_function_privilege('authenticated', 'public.list_communities(text)', 'execute'),
  true, 'authenticated can execute list_communities');

-- Signed out
set local role anon;
select throws_ok($$select * from public.list_communities()$$, '42501', null,
  'anon cannot list communities');

-- Signed in with no user
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select * from public.list_communities()$$, 'P0001', 'not_signed_in',
  'no user means no list');

-- Alice owns three communities
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok($$select public.create_community('Open Club', null, 'open')$$,
  'alice creates Open Club');
select lives_ok($$select public.create_community('Approval Club', null, 'approval')$$,
  'alice creates Approval Club');
select lives_ok($$select public.create_community('Under_Score', null, 'open')$$,
  'alice creates Under_Score');

-- Bob joins Open Club, asks to join Approval Club and owns Bobs Club
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(public.join_community((select id from public.communities where name = 'Open Club')),
  'member', 'Bob joins Open Club');
select is(public.join_community((select id from public.communities where name = 'Approval Club')),
  'pending', 'Bob asks to join Approval Club');
select lives_ok($$select public.create_community('Bobs Club', null, 'open')$$,
  'Bob creates Bobs Club');

-- Carol joins Open Club and Under_Score
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(public.join_community((select id from public.communities where name = 'Open Club')),
  'member', 'Carol joins Open Club');
select is(public.join_community((select id from public.communities where name = 'Under_Score')),
  'member', 'Carol joins Under_Score');

-- Dave joins Open Club and Under_Score
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is(public.join_community((select id from public.communities where name = 'Open Club')),
  'member', 'Dave joins Open Club');
select is(public.join_community((select id from public.communities where name = 'Under_Score')),
  'member', 'Dave joins Under_Score');

-- Alice joins Bobs Club
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(public.join_community((select id from public.communities where name = 'Bobs Club')),
  'member', 'Alice joins Bobs Club');

-- Alice and Dave have a profile picture, Bob and Carol have none (as the test owner)
reset role;
update public.profiles set avatar_path = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg'
  where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.profiles set avatar_path = 'dddddddd-dddd-dddd-dddd-dddddddddddd/abcdef12.jpg'
  where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
set local role authenticated;

-- Dave reads the list (any logged-in user can)
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);

select is((select count(*) from public.list_communities()), 4::bigint,
  'the list has four communities');
select is((select member_count from public.list_communities() where name = 'Open Club'),
  4::bigint, 'Open Club has four members');
select is((select member_count from public.list_communities() where name = 'Approval Club'),
  1::bigint, 'a pending request is not counted');
select is((select first_members from public.list_communities() where name = 'Open Club'),
  array['Alice', 'Bob'], 'the owner comes first, then the next member');
select is((select first_members from public.list_communities() where name = 'Bobs Club'),
  array['Bob', 'Alice'], 'the owner comes first even when another member sorts earlier');
select is((select first_members from public.list_communities() where name = 'Approval Club'),
  array['Alice'], 'a community with only its owner shows one name');

-- Avatars: same people, same order, null where there is no picture
select is((select first_member_avatars from public.list_communities() where name = 'Open Club'),
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg', null],
  'Open Club avatars: Alice has a picture, Bob has none (null)');
select is((select first_member_avatars from public.list_communities() where name = 'Bobs Club'),
  array[null, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg'],
  'Bobs Club avatars follow first_members order (Bob null, then Alice)');
select is((select first_member_avatars from public.list_communities() where name = 'Approval Club'),
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg'],
  'a community with only its owner has one avatar entry');
select is((select first_member_avatars from public.list_communities() where name = 'Under_Score'),
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg', null],
  'Under_Score avatars before the deletion: Alice, then Carol (null)');
select is((select count(*) from public.list_communities()
    where cardinality(first_member_avatars) <> cardinality(first_members)),
  0::bigint, 'first_member_avatars always has as many entries as first_members');

-- Search
select is((select count(*) from public.list_communities('open')), 1::bigint,
  'search ignores case and matches part of the name');
select is((select count(*) from public.list_communities('CLUB')), 3::bigint,
  'search finds every name that contains the text');
select is((select count(*) from public.list_communities('_')), 1::bigint,
  'an underscore is matched literally');
select is((select count(*) from public.list_communities('%')), 0::bigint,
  'a percent sign is matched literally');
select is((select count(*) from public.list_communities('   ')), 4::bigint,
  'a blank search returns everything');
select is((select count(*) from public.list_communities(null)), 4::bigint,
  'a null search returns everything');

-- Order: most members first, then name
select is(array(select name from public.list_communities()),
  array['Open Club', 'Under_Score', 'Bobs Club', 'Approval Club'],
  'the list is ordered by member count, then name');

-- A deleted account is skipped in the first members and in the avatars
reset role;
update public.profiles set deleted_at = now() where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is((select first_members from public.list_communities() where name = 'Under_Score'),
  array['Alice', 'Dave'], 'a deleted account is not shown as a member');
select is((select first_member_avatars from public.list_communities() where name = 'Under_Score'),
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/abcdef12.jpg',
        'dddddddd-dddd-dddd-dddd-dddddddddddd/abcdef12.jpg'],
  'a deleted account is skipped in the avatars too');

select * from finish();
rollback;
