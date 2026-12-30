begin;

select no_plan();

-- Olga organizes and owns, Ned organizes with her, Pia takes part, Mia is a member of the private
-- community, Liv has the link, Sam is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('00000000-0000-0000-0000-00000000000a', 'sl_olga', 'Olga', 'test'),
  ('00000000-0000-0000-0000-00000000000b', 'sl_pia', 'Pia', 'test'),
  ('00000000-0000-0000-0000-00000000000c', 'sl_ned', 'Ned', 'test'),
  ('00000000-0000-0000-0000-00000000000d', 'sl_mia', 'Mia', 'test'),
  ('00000000-0000-0000-0000-00000000000e', 'sl_liv', 'Liv', 'test'),
  ('00000000-0000-0000-0000-00000000000f', 'sl_sam', 'Sam', 'test');

create function pg_temp.person(p text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000000' || case p when 'olga' then 'a' when 'pia' then 'b'
    when 'ned' then 'c' when 'mia' then 'd' when 'liv' then 'e' when 'sam' then 'f' end)::uuid
$$;
create function pg_temp.act(p text) returns text language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.person(p), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.id(p text) returns uuid language sql stable as $$
  select current_setting('test.' || p)::uuid
$$;
create function pg_temp.code(p text) returns text language sql stable as $$
  select current_setting('test.' || p)
$$;
create function pg_temp.save(p_publish boolean, p_name text, p_community uuid, p_private boolean)
returns uuid language sql as $$
  select public.save_cubemeet_plan(null, p_publish, 1::smallint, p_name, 'Bring a mat', 'physical',
    'Link Hall', null, null, null, null, '2099-03-10', '10:00', null, null, 'UTC', p_community,
    '[{"code":"333","formats":["bo1"]}]', 'casual', p_private)
$$;
create function pg_temp.reads(p uuid) returns boolean language sql as $$
  select exists (select 1 from public.cubemeets where id = p)
    or exists (select 1 from public.communities where id = p)
$$;
grant execute on all functions in schema pg_temp to authenticated, anon;

select pg_temp.act('olga');
set local role authenticated;
select set_config('test.c', public.create_community('Link Club zq', 'Our club', 'private')::text, true);
select set_config('test.oc', public.create_community('Open Link Club zq', 'Everyone', 'open')::text, true);
select set_config('test.p', pg_temp.save(true, 'Link Meet zq', null, true)::text, true);
select set_config('test.o', pg_temp.save(true, 'Open Meet zq', null, false)::text, true);
select set_config('test.d', pg_temp.save(false, 'Draft Meet zq', null, true)::text, true);
select set_config('test.cp', pg_temp.save(true, 'Club Meet zq', pg_temp.id('c'), false)::text, true);
reset role;
insert into public.cubemeet_participants (cubemeet_id, profile_id) values
  (pg_temp.id('p'), pg_temp.person('pia'));
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by) values
  (pg_temp.id('p'), pg_temp.person('ned'), pg_temp.person('olga'));
insert into public.community_members (community_id, user_id, status) values
  (pg_temp.id('c'), pg_temp.person('mia'), 'member');

-- 1. Getting the code.
set local role authenticated;
select set_config('test.k', public.get_share_link(pg_temp.id('p')), true);
select matches(pg_temp.code('k'), '^[0-9a-f]{24}$', 'the organizer gets a long code');
select is(public.get_share_link(pg_temp.id('p')), pg_temp.code('k'), 'the same one every time');
select set_config('test.kc', public.get_share_link(p_community_id => pg_temp.id('c')), true);
select matches(pg_temp.code('kc'), '^[0-9a-f]{24}$', 'the owner gets one for the community');
select isnt(pg_temp.code('kc'), pg_temp.code('k'), 'and it is another one');
select matches(public.get_share_link(pg_temp.id('cp')), '^[0-9a-f]{24}$',
  'a Cubemeet that is private through its community has one too');
select throws_ok($$select public.get_share_link(pg_temp.id('o'))$$, 'P0001', 'not_private',
  'a public Cubemeet needs none');
select throws_ok($$select public.get_share_link(null, pg_temp.id('oc'))$$, 'P0001', 'not_private',
  'nor does a public community');
select throws_ok($$select public.get_share_link(pg_temp.id('d'))$$, 'P0001', 'cubemeet_not_found',
  'a draft can not be shared');
select throws_ok($$select public.get_share_link()$$, 'P0001', 'invalid_target', 'nothing to share');
select throws_ok($$select public.get_share_link(pg_temp.id('p'), pg_temp.id('c'))$$, 'P0001',
  'invalid_target', 'one thing at a time');

select pg_temp.act('ned');
select is(public.get_share_link(pg_temp.id('p')), pg_temp.code('k'), 'another organizer gets the same code');
select pg_temp.act('pia');
select throws_ok($$select public.get_share_link(pg_temp.id('p'))$$, 'P0001', 'cubemeet_not_found',
  'a participant does not');
select throws_ok($$select public.renew_share_link(pg_temp.id('p'))$$, 'P0001', 'cubemeet_not_found',
  'nor renews it');
select pg_temp.act('mia');
select throws_ok($$select public.get_share_link(null, pg_temp.id('c'))$$, 'P0001',
  'community_not_found', 'a member does not get the one of the community');
select throws_ok($$select public.renew_share_link(null, pg_temp.id('c'))$$, 'P0001',
  'community_not_found', 'nor renews it');
select throws_ok($$select public.new_share_code()$$, '42501', null, 'the helpers are closed');
select throws_ok($$select public.check_can_share(pg_temp.id('p'), null)$$, '42501', null,
  'both of them');

-- 2. Opening it.
select pg_temp.act('liv');
select is(pg_temp.reads(pg_temp.id('p')), false, 'before the link the Cubemeet is closed');
select throws_ok($$select * from public.open_share_link('nope')$$, 'P0001', 'link_not_found',
  'a wrong code opens nothing');
select throws_ok($$select * from public.open_share_link(null)$$, 'P0001', 'link_not_found',
  'neither does none');
select results_eq($$select * from public.open_share_link(pg_temp.code('k'))$$,
  $$values (pg_temp.id('p'), null::uuid)$$, 'the link leads to the Cubemeet');
select is(pg_temp.reads(pg_temp.id('p')), true, 'and opens it');
select lives_ok($$select * from public.open_share_link(pg_temp.code('k'))$$, 'twice is fine');
select is(pg_temp.reads(pg_temp.id('c')), false, 'the community stays closed');
select results_eq($$select * from public.open_share_link(pg_temp.code('kc'))$$,
  $$values (null::uuid, pg_temp.id('c'))$$, 'its own link leads there');
select is(pg_temp.reads(pg_temp.id('c')), true, 'and opens it');
select is(pg_temp.reads(pg_temp.id('cp')), true, 'with its Cubemeets');
select pg_temp.act('sam');
select is(pg_temp.reads(pg_temp.id('p')), false, 'a stranger still reads nothing');
select pg_temp.act('pia');
select lives_ok($$select * from public.open_share_link(pg_temp.code('k'))$$, 'a participant opens it');
select pg_temp.act('mia');
select lives_ok($$select * from public.open_share_link(pg_temp.code('kc'))$$, 'so does a member');
reset role;
select is((select count(*) from public.link_access where profile_id in
  (pg_temp.person('pia'), pg_temp.person('mia'))), 0::bigint, 'nothing is kept about people who are in');
select is((select count(*) from public.link_access where profile_id = pg_temp.person('liv')), 2::bigint,
  'one line for each link somebody opened');

-- 3. Without an account.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select results_eq(
  $$select cubemeet_id, community_id, name, description, kind, is_private, status, venue,
      event_codes, joining_open from public.preview_share_link(pg_temp.code('k'))$$,
  $$values (pg_temp.id('p'), null::uuid, 'Link Meet zq', 'Bring a mat', 'casual', true, 'upcoming',
      'Link Hall', array['333'], true)$$, 'the preview of a Cubemeet');
select results_eq(
  $$select cubemeet_id, community_id, name, description, is_private, status
    from public.preview_share_link(pg_temp.code('kc'))$$,
  $$values (null::uuid, pg_temp.id('c'), 'Link Club zq', 'Our club', true, null::text)$$,
  'the preview of a community');
select is_empty($$select * from public.preview_share_link('nope')$$, 'a wrong code shows nothing');
select is_empty($$select * from public.get_public_cubemeet(pg_temp.id('p'))$$,
  'without the code the Cubemeet stays closed');
select results_eq($$select name, description, membership_type
    from public.get_public_community(pg_temp.id('oc'))$$,
  $$values ('Open Link Club zq', 'Everyone', 'open')$$, 'a public community shows');
select is_empty($$select * from public.get_public_community(pg_temp.id('c'))$$,
  'a private one does not');
select throws_ok($$select * from public.open_share_link(pg_temp.code('k'))$$, '42501', null,
  'opening needs an account');
select throws_ok($$select public.get_share_link(pg_temp.id('p'))$$, '42501', null, 'so does getting');
select throws_ok($$select public.renew_share_link(pg_temp.id('p'))$$, '42501', null, 'and renewing');
reset role;
select is(
  (select array_agg(a.name order by a.ord)
   from pg_proc f, unnest(f.proargnames, f.proargmodes) with ordinality as a(name, mode, ord)
   where f.oid = 'public.preview_share_link(text)'::regprocedure and a.mode = 't'),
  array['cubemeet_id', 'community_id', 'name', 'description', 'avatar_path', 'kind', 'is_private',
    'status', 'location_type', 'venue', 'address', 'start_date', 'start_time', 'end_date',
    'end_time', 'time_zone', 'event_codes', 'event_names', 'live_rounds', 'joining_open'],
  'the preview has exactly these columns');

-- A full one says so, although visitors get no numbers.
update public.cubemeets set registration_capacity = 1 where id = pg_temp.id('p');
set local role anon;
select is((select joining_open from public.preview_share_link(pg_temp.code('k'))), false,
  'a full Cubemeet is not open');
reset role;
update public.cubemeets set registration_capacity = null where id = pg_temp.id('p');

-- 4. A new link.
select pg_temp.act('olga');
set local role authenticated;
select set_config('test.n', public.renew_share_link(pg_temp.id('p')), true);
select isnt(pg_temp.code('n'), pg_temp.code('k'), 'renewing gives another code');
select is(public.get_share_link(pg_temp.id('p')), pg_temp.code('n'), 'which is now the link');
select pg_temp.act('liv');
select is(pg_temp.reads(pg_temp.id('p')), false, 'whoever only looked is out');
select is(pg_temp.reads(pg_temp.id('c')), true, 'the other link is untouched');
select throws_ok($$select * from public.open_share_link(pg_temp.code('k'))$$, 'P0001',
  'link_not_found', 'the old code is refused');
select pg_temp.act('pia');
select is(pg_temp.reads(pg_temp.id('p')), true, 'a participant stays in');
select pg_temp.act('ned');
select is(pg_temp.reads(pg_temp.id('p')), true, 'so does an organizer');
select pg_temp.act('liv');
select lives_ok($$select * from public.open_share_link(pg_temp.code('n'))$$, 'the new code works');
select lives_ok($$select public.register_for_cubemeet(pg_temp.id('p'))$$, 'and lets her join');
select is(public.join_community(pg_temp.id('c')), 'member', 'the community lets her in at once');

select pg_temp.act('olga');
select set_config('test.nc', public.renew_share_link(null, pg_temp.id('c')), true);
select pg_temp.act('liv');
select is(pg_temp.reads(pg_temp.id('c')), true, 'a new member stays in after a new link');
select pg_temp.act('sam');
select throws_ok($$select * from public.open_share_link(pg_temp.code('kc'))$$, 'P0001',
  'link_not_found', 'the old link of the community is refused');
reset role;
set local role anon;
select is_empty($$select * from public.preview_share_link(pg_temp.code('k'))$$,
  'an old code has no preview');
reset role;

-- Renewing before anybody asked for the first code.
delete from public.share_links where cubemeet_id = pg_temp.id('p');
select pg_temp.act('olga');
set local role authenticated;
select matches(public.renew_share_link(pg_temp.id('p')), '^[0-9a-f]{24}$', 'renewing makes the first one');

-- 5. Removed people need the link, and a link outlives going public.
select lives_ok($$select public.remove_participant(pg_temp.id('p'), pg_temp.person('liv'))$$,
  'Liv is removed');
select set_config('test.k', public.get_share_link(pg_temp.id('p')), true);
select pg_temp.act('liv');
select is(pg_temp.reads(pg_temp.id('p')), false, 'and is out');
reset role;
update public.cubemeets set is_private = false where id = pg_temp.id('p');
select pg_temp.act('sam');
set local role authenticated;
select results_eq($$select * from public.open_share_link(pg_temp.code('k'))$$,
  $$values (pg_temp.id('p'), null::uuid)$$, 'the link still leads to a Cubemeet that went public');
reset role;
select is((select count(*) from public.link_access where profile_id = pg_temp.person('sam')), 0::bigint,
  'without keeping who opened it');
set local role anon;
select is((select is_private from public.preview_share_link(pg_temp.code('k'))), false,
  'and its preview says public');
reset role;

-- 6. Deleted things and people.
update public.profiles set deleted_at = now() where id = pg_temp.person('sam');
set local role authenticated;
select throws_ok($$select * from public.open_share_link(pg_temp.code('k'))$$, 'P0001',
  'not_signed_in', 'a deleted account opens nothing');
reset role;
delete from public.cubemeets where id = pg_temp.id('p');
select is((select count(*) from public.share_links where code = pg_temp.code('k')), 0::bigint,
  'a deleted Cubemeet takes its link along');

select * from finish();
rollback;
