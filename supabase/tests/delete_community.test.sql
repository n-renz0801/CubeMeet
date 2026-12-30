begin;

select plan(19);

-- D14: a deleted community leaves its finished Cubemeets behind, without a community. alice owns the
-- club, bob and carol compete, bob also made a finished and a coming one for the club (he owned it once).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_dc', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_dc', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_dc', 'Carol', 'test');

create function pg_temp.id(person text) returns uuid language sql immutable as $$
  select (repeat(person, 8) || '-' || repeat(person, 4) || '-' || repeat(person, 4) || '-'
    || repeat(person, 4) || '-' || repeat(person, 12))::uuid
$$;
create function pg_temp.be(person text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(person), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.meet(called text) returns uuid language sql as $$
  select id from public.cubemeets where name = called
$$;
create function pg_temp.make(called text, publish boolean, club text) returns void language sql as $$
  select public.save_cubemeet(null, publish, 0::smallint, called, null, 'none', null, null, null, null,
    null, null, null, null, null, 'UTC', (select id from public.communities where name = club))
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.be('a');
select public.create_community('Club dc', null, 'open');
select public.create_community('Other dc', null, 'open');

-- A finished one with times
select pg_temp.make('Finished', true, 'Club dc');
select public.add_cubemeet_events(pg_temp.meet('Finished'), array['333']);
select public.add_round(pg_temp.meet('Finished'), '333', 'mo3');
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet('Finished'), array['333']);
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet('Finished'), array['333']);
select pg_temp.be('a');
select public.start_cubemeet(pg_temp.meet('Finished'));
select public.set_round_status(r.id, 'ongoing')
  from public.cubemeet_rounds r where r.cubemeet_id = pg_temp.meet('Finished');
select public.save_solve(r.id, pg_temp.id(who), n, 'time', 1000 + 10 * n)
  from public.cubemeet_rounds r, generate_series(1, 3) n, unnest(array['b', 'c']) who
  where r.cubemeet_id = pg_temp.meet('Finished');
select public.conclude_cubemeet(pg_temp.meet('Finished'));

select pg_temp.make('Live', true, 'Club dc');
select public.start_cubemeet(pg_temp.meet('Live'));
select pg_temp.make('Coming', true, 'Club dc');
select pg_temp.make('Draft', false, 'Club dc');
select pg_temp.make('Elsewhere', true, 'Other dc');
select pg_temp.make('Independent', true, null);

select pg_temp.be('b');
select pg_temp.make('Bob finished', true, null);
select public.start_cubemeet(pg_temp.meet('Bob finished'));
select public.conclude_cubemeet(pg_temp.meet('Bob finished'));
select pg_temp.make('Bob coming', true, null);
reset role;
update public.cubemeets set community_id = (select id from public.communities where name = 'Club dc')
  where name in ('Bob finished', 'Bob coming');
update public.cubemeets set finished_at = '2026-01-10 10:00+00' where name = 'Finished';
select set_config('test.club', (select id from public.communities where name = 'Club dc')::text, true);

select is(
  (select confdeltype::text from pg_constraint where conname = 'cubemeets_community_id_fkey'),
  'n', 'the link to a community is emptied, not followed');

-- Only the owner
set local role authenticated;
select pg_temp.be('b');
select throws_ok($$select public.delete_community(current_setting('test.club')::uuid)$$,
  'P0001', 'not_owner', 'someone else cannot delete it');
select is((select count(*) from public.cubemeets where community_id = current_setting('test.club')::uuid
  and name <> 'Draft'), 5::bigint, 'and nothing is lost by trying');
select is((select count(*) from public.list_community_records(current_setting('test.club')::uuid)),
  4::bigint, 'the club has records');

select pg_temp.be('a');
select lives_ok($$select public.delete_community(current_setting('test.club')::uuid)$$,
  'the owner deletes it');
select throws_ok($$select public.delete_community(current_setting('test.club')::uuid)$$,
  'P0001', 'community_not_found', 'only once');

reset role;
select is((select count(*) from public.communities where name = 'Club dc'), 0::bigint, 'it is gone');
select is((select count(*) from public.community_members
  where community_id = current_setting('test.club')::uuid), 0::bigint, 'and so are its members');
select results_eq(
  $$select name from public.cubemeets where name in ('Finished', 'Bob finished', 'Live', 'Coming',
    'Draft', 'Bob coming') order by name$$,
  $$values ('Bob finished'), ('Finished')$$,
  'only the finished ones stay, also one that someone else made');
select is((select count(*) from public.cubemeets
  where name in ('Finished', 'Bob finished') and community_id is not null), 0::bigint,
  'without a community');
select is((select status from public.cubemeets where name = 'Finished'), 'concluded',
  'they are still finished');
select is((select finished_at from public.cubemeets where name = 'Finished'),
  '2026-01-10 10:00+00'::timestamptz, 'on the same day as before');
select is((select count(*) from public.cubemeet_participants
  where cubemeet_id = pg_temp.meet('Finished')), 2::bigint, 'with their people');
select is((select count(*) from public.cubemeet_solves s
  join public.cubemeet_rounds r on r.id = s.round_id
  where r.cubemeet_id = pg_temp.meet('Finished')), 6::bigint, 'and their times');
select is((select count(*) from public.cubemeets where name = 'Independent'), 1::bigint,
  'an independent one is left alone');
select is((select co.name from public.cubemeets c join public.communities co on co.id = c.community_id
  where c.name = 'Elsewhere'), 'Other dc', 'and so is one of another community');

-- What people see
set local role authenticated;
select pg_temp.be('c');
select is((select community_name from public.list_cubemeets('concluded', null, 20, 0)
  where name = 'Finished'), null, 'the list shows it without a community');
select isnt_empty(
  $$select 1 from public.list_concluded_results(pg_temp.id('c'), null)$$,
  'its results still count for the people in it');
select is((select count(*) from public.list_community_records(current_setting('test.club')::uuid)),
  0::bigint, 'the records of the club are gone');

select * from finish();
rollback;
