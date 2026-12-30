begin;

select plan(26);

-- Alice creates and owns the community, Persons 1 and 2 compete.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_kind', 'Alice', 'test'),
  ('00000000-0000-0000-0000-000000000001', 'kind_p1', 'Person 1', 'test'),
  ('00000000-0000-0000-0000-000000000002', 'kind_p2', 'Person 2', 'test');
insert into public.communities (id, owner_id, name) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Kind Club zq');

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

-- Saves with the given kind; null leaves it out.
create function pg_temp.save(p_id uuid, p_publish boolean, p_name text, p_kind text)
returns uuid language sql as $$
  select public.save_cubemeet_plan(p_id, p_publish, 1::smallint, p_name, null, 'none', null, null,
    null, null, null, null, null, null, null, 'UTC', null, '[]'::jsonb, p_kind)
$$;
create function pg_temp.edit(p_id uuid, p_kind text)
returns uuid language sql as $$
  select public.update_cubemeet(p_id, 'Kind Edit zq', null, 'none', null, null, null, null, null,
    null, null, null, null, 'UTC', null, p_kind)
$$;
create function pg_temp.kind_of(p_id uuid)
returns text language sql as $$ select kind from public.cubemeets where id = p_id $$;

-- 1. Choosing and changing it.
select is(pg_temp.kind_of(public.save_cubemeet_plan(null, false, 1::smallint, 'Old App', null,
  'none', null, null, null, null, null, null, null, null, null, 'UTC', null, '[]'::jsonb)),
  'competitive', 'without a kind it is Competitive');
select set_config('test.k', pg_temp.save(null, false, 'Kind Edit zq', 'casual')::text, true);
select is(pg_temp.kind_of(current_setting('test.k')::uuid), 'casual', 'a draft can be Casual');
select lives_ok($$select pg_temp.save(current_setting('test.k')::uuid, true, 'Kind Edit zq', null)$$,
  'it is published by an app that knows no kinds');
select is(pg_temp.kind_of(current_setting('test.k')::uuid), 'casual', 'and stays Casual');
select throws_ok($$select pg_temp.save(null, false, 'Bad Kind', 'official')$$,
  '23514', null, 'another word is refused');
select lives_ok($$select pg_temp.edit(current_setting('test.k')::uuid, 'competitive')$$,
  'it can change before the start');
select is(pg_temp.kind_of(current_setting('test.k')::uuid), 'competitive', 'and did');
select throws_ok($$select pg_temp.edit(current_setting('test.k')::uuid, 'official')$$,
  '23514', null, 'another word is refused while editing too');
select public.start_cubemeet(current_setting('test.k')::uuid);
select throws_ok($$select pg_temp.edit(current_setting('test.k')::uuid, 'casual')$$,
  'P0001', 'kind_locked', 'it is locked after the start');
select lives_ok($$select pg_temp.edit(current_setting('test.k')::uuid, 'competitive')$$,
  'the rest can still be edited');
select lives_ok($$select pg_temp.edit(current_setting('test.k')::uuid, null)$$,
  'also by an app that knows no kinds');
select is(has_function_privilege('anon',
  'public.update_cubemeet(uuid,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid,text,boolean)',
  'execute'), false, 'anon cannot execute update_cubemeet');

-- 2. Records. Each Cubemeet has one 3x3 round with one attempt; the Casual one is much faster and
-- lies between the two others.
create function pg_temp.meet(p_name text, p_date date, p_kind text, p_one int, p_two int)
returns uuid
language plpgsql
as $$
declare
  v_meet uuid;
  v_round uuid;
begin
  v_meet := public.save_cubemeet_plan(null, true, 0::smallint, p_name, null, 'none', null, null,
    null, null, null, p_date, '10:00'::time, null, null, 'UTC',
    'cccccccc-cccc-cccc-cccc-cccccccccccc', '[{"code":"333","formats":["bo1"]}]'::jsonb, p_kind);
  select id into v_round from public.cubemeet_rounds where cubemeet_id = v_meet;
  insert into public.cubemeet_participants (cubemeet_id, profile_id) values
    (v_meet, '00000000-0000-0000-0000-000000000001'), (v_meet, '00000000-0000-0000-0000-000000000002');
  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code) values
    (v_meet, '00000000-0000-0000-0000-000000000001', '333'),
    (v_meet, '00000000-0000-0000-0000-000000000002', '333');
  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code) values
    (v_round, '00000000-0000-0000-0000-000000000001', v_meet, '333'),
    (v_round, '00000000-0000-0000-0000-000000000002', v_meet, '333')
  on conflict do nothing;
  insert into public.cubemeet_solves
    (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty) values
    (v_round, '00000000-0000-0000-0000-000000000001', 1, 'time', p_one, 'none'),
    (v_round, '00000000-0000-0000-0000-000000000002', 1, 'time', p_two, 'none');
  update public.cubemeets set status = 'concluded', finished_at = now() where id = v_meet;
  return v_round;
end;
$$;
select set_config('test.a', pg_temp.meet('Kind A zq', '2026-01-10', 'competitive', 1000, 1200)::text, true);
select set_config('test.b', pg_temp.meet('Kind B zq', '2026-02-10', 'casual', 500, 600)::text, true);
select set_config('test.c', pg_temp.meet('Kind C zq', '2026-03-10', 'competitive', 900, 1300)::text, true);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

select results_eq(
  $$select value_cs, cubemeet_name
    from public.list_personal_records('00000000-0000-0000-0000-000000000001')$$,
  $$values (900, 'Kind C zq'::text)$$, 'a faster Casual time is no personal record');
select results_eq(
  $$select value_cs, cubemeet_name
    from public.list_community_records('cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  $$values (900, 'Kind C zq'::text)$$, 'nor a community record');
select results_eq(
  $$select value_cs, cubemeet_name
    from public.list_profile_community_records('00000000-0000-0000-0000-000000000001')$$,
  $$values (900, 'Kind C zq'::text)$$, 'nor on the profile');
select results_eq(
  $$select * from public.get_profile_statistics('00000000-0000-0000-0000-000000000001')$$,
  $$values (2, 1, 2, 2, 1)$$, 'the statistics leave it out');
select results_eq(
  $$select cubemeet_name, single_cs, single_pr_attempt
    from public.list_profile_results('00000000-0000-0000-0000-000000000001')$$,
  $$values ('Kind C zq'::text, 900, 1::smallint), ('Kind A zq', 1000, null)$$,
  'the results leave it out, and the next best is still a personal best');
select is((select count(*) from public.list_round_records(current_setting('test.b')::uuid)),
  0::bigint, 'no marks in a Casual round');
select results_eq(
  $$select profile_id, value_cs, mark from public.list_round_records(current_setting('test.c')::uuid)$$,
  $$values ('00000000-0000-0000-0000-000000000001'::uuid, 900, 'community'::text)$$,
  'a Casual time takes no mark away from a later round');
select results_eq(
  $$select display_name, result_rank::integer from public.list_round_results(current_setting('test.b')::uuid)
    order by result_rank$$,
  $$values ('Person 1'::text, 1), ('Person 2', 2)$$, 'a Casual round still has its standings');
select is((select count(*) from public.cubemeet_participants p
  join public.cubemeets c on c.id = p.cubemeet_id
  where p.profile_id = '00000000-0000-0000-0000-000000000001' and c.status = 'concluded'
    and c.kind = 'casual'), 1::bigint, 'it is in the history');
select results_eq(
  $$select kind, cubemeet_name from public.list_home_lately(20)
    where cubemeet_name like 'Kind % zq' order by 1, 2$$,
  $$values ('podium'::text, 'Kind A zq'::text), ('podium', 'Kind B zq'), ('podium', 'Kind C zq'),
    ('record', 'Kind C zq')$$,
  'on Home a Casual one has a podium card but no record card');

-- 3. Reading it.
select results_eq(
  $$select name, kind from public.list_cubemeets(p_search => 'Kind', p_community_id =>
    'cccccccc-cccc-cccc-cccc-cccccccccccc') order by name$$,
  $$values ('Kind A zq'::text, 'competitive'::text), ('Kind B zq', 'casual'),
    ('Kind C zq', 'competitive')$$, 'the list returns it');
select is((select count(*) from public.list_home_cubemeets() where kind is null), 0::bigint,
  'Home returns it');

reset role;
select set_config('test.b_meet', (select cubemeet_id::text from public.cubemeet_rounds
  where id = current_setting('test.b')::uuid), true);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq(
  $$select name, kind from public.list_public_cubemeets(p_search => 'Kind B zq')$$,
  $$values ('Kind B zq'::text, 'casual'::text)$$, 'the list for visitors returns it');
select is((select kind from public.get_public_cubemeet(current_setting('test.b_meet')::uuid)),
  'casual', 'and so does the page for visitors');

select * from finish();
rollback;
