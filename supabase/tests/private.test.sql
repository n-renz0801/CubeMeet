begin;

select plan(83);

-- Olga organizes and owns the communities. Pia takes part, Ned organizes with her, Mia is a member of
-- the private community, Liv opened both links, Sam is a stranger.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('00000000-0000-0000-0000-00000000000a', 'pv_olga', 'Olga', 'test'),
  ('00000000-0000-0000-0000-00000000000b', 'pv_pia', 'Pia', 'test'),
  ('00000000-0000-0000-0000-00000000000c', 'pv_ned', 'Ned', 'test'),
  ('00000000-0000-0000-0000-00000000000d', 'pv_mia', 'Mia', 'test'),
  ('00000000-0000-0000-0000-00000000000e', 'pv_liv', 'Liv', 'test'),
  ('00000000-0000-0000-0000-00000000000f', 'pv_sam', 'Sam', 'test');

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
create function pg_temp.save(p_id uuid, p_publish boolean, p_name text, p_community uuid,
  p_private boolean, p_events jsonb default '[{"code":"333","formats":["bo1"]}]')
returns uuid language sql as $$
  select public.save_cubemeet_plan(p_id, p_publish, 1::smallint, p_name, 'Secret text', 'physical',
    'Secret Hall', null, null, null, null, '2099-03-10', '10:00', null, null, 'UTC', p_community,
    p_events, 'competitive', p_private)
$$;
create function pg_temp.edit(p_id uuid, p_community uuid, p_private boolean)
returns uuid language sql as $$
  select public.update_cubemeet(p_id, 'Private Meet zq', 'Secret text', 'physical', 'Secret Hall',
    null, null, null, null, '2099-03-10', '10:00', null, null, 'UTC', p_community, null, p_private)
$$;
-- What a person can read of a Cubemeet, straight from the tables, as one word.
create function pg_temp.sees(p uuid) returns text language sql as $$
  select concat_ws(' ',
    case when exists (select 1 from public.cubemeets where id = p) then 'page' end,
    case when exists (select 1 from public.cubemeet_events where cubemeet_id = p) then 'events' end,
    case when exists (select 1 from public.cubemeet_rounds where cubemeet_id = p) then 'rounds' end,
    case when exists (select 1 from public.cubemeet_participants where cubemeet_id = p) then 'people' end,
    case when exists (select 1 from public.cubemeet_organizers where cubemeet_id = p) then 'organizers' end)
$$;
grant execute on all functions in schema pg_temp to authenticated, anon;

-- 1. The switch.
select pg_temp.act('olga');
set local role authenticated;
select set_config('test.p', pg_temp.save(null, false, 'Private Meet zq', null, true)::text, true);
select is((select is_private from public.cubemeets where id = pg_temp.id('p')), true,
  'a draft can be private');
select lives_ok($$select pg_temp.save(pg_temp.id('p'), true, 'Private Meet zq', null, null)$$,
  'an app that knows no private ones publishes it');
select is((select is_private from public.cubemeets where id = pg_temp.id('p')), true,
  'and it stays private');
select set_config('test.o', pg_temp.save(null, true, 'Open Meet zq', null, null)::text, true);
select is((select is_private from public.cubemeets where id = pg_temp.id('o')), false,
  'without the switch it is public');

-- 2. The communities.
select set_config('test.c', public.create_community('Private Club zq', null, 'private')::text, true);
select set_config('test.oc', public.create_community('Open Club zq', null, 'open')::text, true);
select throws_ok($$select public.create_community('Odd Club zq', null, 'secret')$$, '23514', null,
  'another word is refused');
select set_config('test.cp', pg_temp.save(null, true, 'Club Meet zq', pg_temp.id('c'), false)::text, true);
select set_config('test.cq', pg_temp.save(null, true, 'Club Both zq', pg_temp.id('c'), true)::text, true);

reset role;
insert into public.cubemeet_participants (cubemeet_id, profile_id) values
  (pg_temp.id('p'), pg_temp.person('pia')), (pg_temp.id('cp'), pg_temp.person('pia'));
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by) values
  (pg_temp.id('p'), pg_temp.person('ned'), pg_temp.person('olga'));
insert into public.community_members (community_id, user_id, status) values
  (pg_temp.id('c'), pg_temp.person('mia'), 'member');
insert into public.link_access (profile_id, cubemeet_id) values
  (pg_temp.person('liv'), pg_temp.id('p'));
insert into public.link_access (profile_id, community_id) values
  (pg_temp.person('liv'), pg_temp.id('c'));

-- 3. Who can open the private Cubemeet, and what follows from it.
create function pg_temp.all_of(p text) returns text language sql as $$
  select pg_temp.act(p);
  select pg_temp.sees(pg_temp.id('p')) || ' | ' || pg_temp.sees(pg_temp.id('cp')) || ' | '
    || pg_temp.sees(pg_temp.id('cq'));
$$;
grant execute on function pg_temp.all_of(text) to authenticated;
set local role authenticated;
select is(pg_temp.all_of('olga'), 'page events rounds people organizers | page events rounds people organizers | page events rounds organizers', 'the creator reads all');
select is(pg_temp.all_of('pia'), 'page events rounds people organizers | page events rounds people organizers | ', 'a participant reads theirs');
select is(pg_temp.all_of('ned'), 'page events rounds people organizers |  | ', 'an organizer reads theirs');
select is(pg_temp.all_of('mia'), ' | page events rounds people organizers | page events rounds organizers', 'a member reads those of the community');
select is(pg_temp.all_of('liv'), 'page events rounds people organizers | page events rounds people organizers | page events rounds organizers', 'the links open them');
select is(pg_temp.all_of('sam'), ' |  | ', 'a stranger reads nothing');
select is((select count(*) from public.cubemeets where name = 'Open Meet zq'), 1::bigint,
  'but does read public ones');

-- The policies and the functions agree for everyone and every published Cubemeet and community.
reset role;
create function pg_temp.readable(p text) returns bigint language plpgsql as $$
declare v bigint;
begin
  perform pg_temp.act(p);
  set local role authenticated;
  create temp table seen_m on commit drop as select id from public.cubemeets where status <> 'draft';
  create temp table seen_c on commit drop as select id from public.communities;
  reset role;
  select (select count(*) from public.cubemeets c where c.status <> 'draft'
      and public.can_open_cubemeet(c.id) <> exists (select 1 from seen_m s where s.id = c.id))
    + (select count(*) from public.communities c
      where public.can_open_community(c.id) <> exists (select 1 from seen_c s where s.id = c.id))
  into v;
  drop table seen_m; drop table seen_c;
  return v;
end;
$$;
grant temporary on database postgres to authenticated;
select is(pg_temp.readable(x), 0::bigint, x || ': the policies and the functions agree')
from unnest(array['olga', 'pia', 'ned', 'mia', 'liv', 'sam']) x;

-- 4. Functions that pass by the policies.
select pg_temp.act('sam');
set local role authenticated;
select throws_ok($$select * from public.get_registration(pg_temp.id('p'))$$, 'P0001',
  'cubemeet_not_found', 'a stranger gets no registration');
select is(public.cubemeet_going_count(pg_temp.id('p')), 0, 'nor how many go');
select throws_ok($$select public.register_for_cubemeet(pg_temp.id('p'), '{333}')$$, 'P0001',
  'cubemeet_not_found', 'nor joins');
select throws_ok($$select public.register_for_cubemeet(pg_temp.id('cp'), '{333}')$$, 'P0001',
  'cubemeet_not_found', 'nor one of a private community');
select throws_ok($$select public.join_community(pg_temp.id('c'))$$, 'P0001',
  'community_not_found', 'nor the community');
select is((select count(*) from public.list_cubemeets(p_search => 'zq')), 1::bigint,
  'the list has the public one only');
select is((select count(*) from public.list_communities('zq')), 1::bigint,
  'so has the list of communities');
select is((select count(*) from public.list_home_cubemeets() where name like '%zq'
  and name <> 'Open Meet zq'), 0::bigint, 'and Home');
select is((select count(*) from public.community_members where community_id = pg_temp.id('c')),
  0::bigint, 'a stranger does not read its members');
select throws_ok($$select * from public.link_access$$, '42501', null, 'nobody reads who opened a link');
select throws_ok($$select * from public.share_links$$, '42501', null, 'nor the links');
select throws_ok($$insert into public.link_access (profile_id, cubemeet_id)
  values (pg_temp.person('sam'), pg_temp.id('p'))$$, '42501', null, 'nor lets themself in');
select throws_ok($$select public.can_open_cubemeet(pg_temp.id('p'))$$, '42501', null,
  'the checks are not for the app');
select throws_ok($$select * from public.list_concluded_results(null, null)$$, '42501', null,
  'nor are all results');
select throws_ok($$select * from public.community_record_holders(pg_temp.id('c'))$$, '42501', null,
  'nor the unchecked records');

-- 5. The private page.
select results_eq(
  $$select name, kind, status, start_date, organizer_id, organizer_name, organizer_username
    from public.get_private_cubemeet(pg_temp.id('p'))$$,
  $$values ('Private Meet zq'::text, 'competitive'::text, 'upcoming'::text, '2099-03-10'::date,
    pg_temp.person('olga'), 'Olga'::text, 'pv_olga'::text)$$, 'a stranger gets the private page');
select unalike((select row_to_json(x)::text from public.get_private_cubemeet(pg_temp.id('p')) x),
  '%Secret%', 'without the place or the description');
select is((select name from public.get_private_cubemeet(pg_temp.id('cp'))), 'Club Meet zq',
  'also for one of a private community');
select is_empty($$select 1 from public.get_private_cubemeet(pg_temp.id('o'))$$,
  'a public one has none');
select results_eq($$select name, owner_name from public.get_private_community(pg_temp.id('c'))$$,
  $$values ('Private Club zq'::text, 'Olga'::text)$$, 'a private community has one');
select is_empty($$select 1 from public.get_private_community(pg_temp.id('oc'))$$,
  'an open one has none');

select pg_temp.act('olga');
select set_config('test.d', pg_temp.save(null, false, 'Draft zq', null, true)::text, true);
select pg_temp.act('sam');
select is_empty($$select 1 from public.get_private_cubemeet(pg_temp.id('d'))$$,
  'neither has a draft');

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.list_public_cubemeets(p_search => 'zq')), 1::bigint,
  'visitors find the public one only');
select is_empty($$select 1 from public.get_public_cubemeet(pg_temp.id('p'))$$, 'a private one is not there');
select is_empty($$select 1 from public.get_public_cubemeet(pg_temp.id('cp'))$$,
  'nor one of a private community');
select throws_ok($$select * from public.get_private_cubemeet(pg_temp.id('p'))$$, '42501', null,
  'visitors get no private page');
select throws_ok($$select * from public.list_profile_cubemeets(pg_temp.person('pia'))$$, '42501', null,
  'nor a history');
reset role;

-- 6. The lists say it, for the lock.
set local role authenticated;
select pg_temp.act('pia');
select results_eq(
  $$select name, is_private, community_name from public.list_cubemeets(p_search => 'zq') order by name$$,
  $$values ('Club Meet zq'::text, true, null::text), ('Open Meet zq', false, null),
    ('Private Meet zq', true, null)$$,
  'a participant sees the lock, also when the community stays hidden');
select is((select bool_and(is_private = (name <> 'Open Meet zq'))
  from public.list_home_cubemeets() where name like '%zq'), true, 'Home says it too');
select pg_temp.act('mia');
select results_eq(
  $$select name, is_private, community_name from public.list_cubemeets(p_search => 'zq') order by name$$,
  $$values ('Club Both zq'::text, true, 'Private Club zq'::text), ('Club Meet zq', true, 'Private Club zq'),
    ('Open Meet zq', false, null)$$, 'a member sees it too');
select is((select membership_type from public.list_communities('Private Club')), 'private',
  'members find the community');
select pg_temp.act('liv');
select is_empty($$select 1 from public.list_communities('Private Club')$$,
  'whoever only looked does not find it in the list');

-- 7. Joining with access.
select lives_ok($$select public.register_for_cubemeet(pg_temp.id('p'), '{333}')$$, 'with the link you can join');
select is(public.join_community(pg_temp.id('c')), 'member', 'and join the community right away');

-- 8. Withdrawing keeps access, being removed ends it.
select pg_temp.act('pia');
select public.withdraw_from_cubemeet(pg_temp.id('p'));
select is(pg_temp.sees(pg_temp.id('p')), 'page events rounds people organizers', 'after withdrawing you may still look');
select lives_ok($$select public.register_for_cubemeet(pg_temp.id('p'), '{333}')$$, 'and join again');
select pg_temp.act('olga');
select public.remove_participant(pg_temp.id('p'), pg_temp.person('pia'));
select public.remove_participant(pg_temp.id('p'), pg_temp.person('liv'));
select public.remove_organizer(pg_temp.id('p'), pg_temp.person('ned'));
select pg_temp.act('pia');
select is(pg_temp.sees(pg_temp.id('p')), '', 'being removed ends it');
select pg_temp.act('liv');
select is(pg_temp.sees(pg_temp.id('p')), '', 'also for someone who had the link');
select pg_temp.act('ned');
select is(pg_temp.sees(pg_temp.id('p')), '', 'and for an organizer');
select pg_temp.act('liv');
select public.leave_community(pg_temp.id('c'));
select is((select count(*) from public.communities where id = pg_temp.id('c')), 0::bigint,
  'leaving a private community ends it');
select pg_temp.act('olga');
select public.remove_community_member(pg_temp.id('c'), pg_temp.person('mia'));
select pg_temp.act('mia');
select is(pg_temp.sees(pg_temp.id('cp')), '', 'being removed from it too');

-- An invitation and an offer open it while they wait.
select pg_temp.act('olga');
select public.invite_to_community(pg_temp.id('c'), pg_temp.person('mia'));
select public.offer_cubemeet_ownership(pg_temp.id('p'), pg_temp.person('ned'));
select pg_temp.act('mia');
select is((select name from public.communities where id = pg_temp.id('c')), 'Private Club zq',
  'an invited person can open the community');
select is((select count(*) from public.list_communities('Private Club')), 1::bigint, 'and finds it');
select public.respond_to_community_invitation(pg_temp.id('c'), false);
select is((select count(*) from public.communities where id = pg_temp.id('c')), 0::bigint,
  'after saying no it is closed');
select pg_temp.act('ned');
select is((select count(*) from public.cubemeets where id = pg_temp.id('p')), 1::bigint,
  'whoever it is offered to can look');

-- 9. Changing it later.
select pg_temp.act('olga');
select pg_temp.edit(pg_temp.id('p'), null, null);
select is((select is_private from public.cubemeets where id = pg_temp.id('p')), true,
  'an app that knows no private ones changes nothing');
select pg_temp.edit(pg_temp.id('p'), null, false);
select pg_temp.act('sam');
select is((select count(*) from public.cubemeets where id = pg_temp.id('p')), 1::bigint, 'made public, everyone reads it');
select pg_temp.act('olga');
select pg_temp.edit(pg_temp.id('p'), pg_temp.id('c'), false);
select pg_temp.act('sam');
select is((select count(*) from public.cubemeets where id = pg_temp.id('p')), 0::bigint, 'in a private community it closes');

-- Someone who asked first stays waiting when it becomes private, and may join when it opens.
select pg_temp.act('olga');
select set_config('test.ac', public.create_community('Asking Club zq', null, 'approval')::text, true);
select pg_temp.act('sam');
select is(public.join_community(pg_temp.id('ac')), 'pending', 'asking first still asks');
select pg_temp.act('olga');
select public.update_community(pg_temp.id('ac'), 'Asking Club zq', null, 'private');
select is((select status from public.community_members where community_id = pg_temp.id('ac')
  and user_id = pg_temp.person('sam')), 'pending', 'a private one keeps the request waiting');
select pg_temp.act('sam');
select is((select count(*) from public.communities where id = pg_temp.id('ac')), 1::bigint,
  'and the person who asked still opens it');

-- 10. Records and the profile are the same for everyone.
reset role;
select set_config('test.r', (select id::text from public.cubemeet_rounds
  where cubemeet_id = pg_temp.id('cp')), true);
insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
values (pg_temp.id('cp'), pg_temp.person('pia'), '333');
insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
values (pg_temp.id('r'), pg_temp.person('pia'), pg_temp.id('cp'), '333') on conflict do nothing;
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
values (pg_temp.id('r'), pg_temp.person('pia'), 1, 'time', 900, 'none');
update public.cubemeets set status = 'concluded', finished_at = now() where id = pg_temp.id('cp');
set local role authenticated;
select pg_temp.act('sam');
select results_eq(
  $$select value_cs, cubemeet_name from public.list_personal_records(pg_temp.person('pia'))$$,
  $$values (900, 'Club Meet zq'::text)$$, 'a private best shows on the profile');
select results_eq(
  $$select value_cs, community_name from public.list_profile_community_records(pg_temp.person('pia'))$$,
  $$values (900, 'Private Club zq'::text)$$, 'also as a community record');
select results_eq(
  $$select * from public.get_profile_statistics(pg_temp.person('pia'))$$,
  $$values (1, 1, 1, 1, 1)$$, 'and in the numbers');
select is((select count(*) from public.list_profile_results(pg_temp.person('pia'))), 1::bigint,
  'and in the results');
select results_eq(
  $$select name, is_private, venue, location_type, event_codes
    from public.list_profile_cubemeets(pg_temp.person('pia'))$$,
  $$values ('Club Meet zq'::text, true, null::text, null::text, '{333}'::text[])$$,
  'the history names it without the place');
select is_empty($$select 1 from public.list_community_records(pg_temp.id('c'))$$,
  'the records of the community itself are closed');
select is_empty($$select 1 from public.list_round_records(pg_temp.id('r'))$$, 'so are the marks of the round');
select is_empty($$select 1 from public.list_round_results(pg_temp.id('r'))$$, 'and the standings');
select is_empty($$select 1 from public.list_attempt_scrambles(pg_temp.id('r'), pg_temp.person('pia'))$$,
  'and the scrambles');
select pg_temp.act('pia');
select is((select venue from public.list_profile_cubemeets(pg_temp.person('pia'))), 'Secret Hall',
  'whoever can open it gets the place');
select pg_temp.act('olga');
select is((select value_cs from public.list_community_records(pg_temp.id('c'))), 900,
  'the owner sees the community records');

-- 11. Deleting the community leaves nothing public.
select public.delete_community(pg_temp.id('c'));
select pg_temp.act('sam');
select is((select count(*) from public.cubemeets where id = pg_temp.id('cp')), 0::bigint,
  'its finished Cubemeet stays private');
select pg_temp.act('pia');
select is((select is_private from public.cubemeets where id = pg_temp.id('cp')), true,
  'and says so to whoever was there');

-- 12. A deleted account leaves no access behind.
reset role;
insert into public.link_access (profile_id, cubemeet_id) values (pg_temp.person('liv'), pg_temp.id('cp'));
select public.delete_account_data(pg_temp.person('liv'));
select is((select count(*) from public.link_access where profile_id = pg_temp.person('liv')), 0::bigint,
  'a deleted account has no access left');

select * from finish();
rollback;
