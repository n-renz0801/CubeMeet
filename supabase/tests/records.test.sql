begin;

select plan(16);

-- Alice (creator and community owner), Frank (stranger) and three competitors.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rec', 'Alice', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_rec', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'rec_p' || g, 'Person ' || g, 'test'
from generate_series(1, 3) as g;
insert into public.communities (id, owner_id, name) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Rec Club zq');

select is(has_function_privilege('anon', 'public.list_concluded_results(uuid, uuid)', 'execute'),
  false, 'anon cannot execute list_concluded_results');
select is(has_function_privilege('anon', 'public.list_personal_records(uuid)', 'execute'),
  false, 'anon cannot execute list_personal_records');
select is(has_function_privilege('anon', 'public.list_community_records(uuid)', 'execute'),
  false, 'anon cannot execute list_community_records');
select is(has_function_privilege('anon', 'public.list_profile_community_records(uuid)', 'execute'),
  false, 'anon cannot execute list_profile_community_records');
select is(has_function_privilege('anon', 'public.get_profile_statistics(uuid)', 'execute'),
  false, 'anon cannot execute get_profile_statistics');

-- Setup runs as the owner of the tables, with Alice's claims for the functions.
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

-- A published Cubemeet with one 3x3 round. Returns the round id.
create function pg_temp.meet(p_name text, p_date date, p_community uuid, p_people int[], p_format text)
returns uuid
language plpgsql
as $$
declare
  v_meet uuid;
  v_round uuid;
begin
  v_meet := public.save_cubemeet(null, true, 0::smallint, p_name, null, 'none', null, null, null,
    null, null, p_date, '10:00'::time, null, null, 'UTC', p_community);
  perform public.add_cubemeet_events(v_meet, array['333']);
  insert into public.cubemeet_participants (cubemeet_id, profile_id)
  select v_meet, ('00000000-0000-0000-0000-00000000000' || g)::uuid from unnest(p_people) as g;
  insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
  select v_meet, ('00000000-0000-0000-0000-00000000000' || g)::uuid, '333'
  from unnest(p_people) as g;
  v_round := public.add_round(v_meet, '333', p_format);
  insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
  select v_round, ('00000000-0000-0000-0000-00000000000' || g)::uuid, v_meet, '333'
  from unnest(p_people) as g
  on conflict do nothing;
  return v_round;
end;
$$;

-- Times in attempt order; null is a DNF.
create function pg_temp.solves(p_round uuid, p_person int, p_times int[])
returns void
language sql
as $$
  insert into public.cubemeet_solves
    (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
  select p_round, ('00000000-0000-0000-0000-00000000000' || p_person)::uuid, t.n,
    case when t.cs is null then 'dnf' else 'time' end, t.cs, 'none'
  from unnest(p_times) with ordinality as t(cs, n)
$$;

select set_config('test.a', pg_temp.meet('Meet A', '2026-01-10',
  'cccccccc-cccc-cccc-cccc-cccccccccccc', array[1, 2, 3], 'ao5')::text, true);
select set_config('test.b', pg_temp.meet('Meet B', '2026-02-10',
  'cccccccc-cccc-cccc-cccc-cccccccccccc', array[1, 2], 'ao5')::text, true);
select set_config('test.c', pg_temp.meet('Meet C', '2026-03-10', null, array[1], 'bo1')::text, true);
select set_config('test.d', pg_temp.meet('Meet D', '2026-04-10',
  'cccccccc-cccc-cccc-cccc-cccccccccccc', array[3], 'bo1')::text, true);

select pg_temp.solves(current_setting('test.a')::uuid, 1, array[1000, 1100, 1200, 1300, 1400]);
select pg_temp.solves(current_setting('test.a')::uuid, 2, array[900, null, null, 1500, 1600]);
select pg_temp.solves(current_setting('test.a')::uuid, 3, array[1000]);
select pg_temp.solves(current_setting('test.b')::uuid, 1, array[900, 1100, 1100, 1100, 1300]);
select pg_temp.solves(current_setting('test.b')::uuid, 2, array[1100, 1100, 1100, 1100, 1100]);
select pg_temp.solves(current_setting('test.c')::uuid, 1, array[500]);
select pg_temp.solves(current_setting('test.d')::uuid, 3, array[100]);

-- Meet D stays Upcoming, so it must not count.
update public.cubemeets set status = 'concluded'
where id in (
  select cubemeet_id from public.cubemeet_rounds
  where id in (current_setting('test.a')::uuid, current_setting('test.b')::uuid,
    current_setting('test.c')::uuid)
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);

select results_eq(
  $$select record_type, value_cs, cubemeet_name
    from public.list_personal_records('00000000-0000-0000-0000-000000000001')$$,
  $$values ('single'::text, 500, 'Meet C'::text), ('average', 1100, 'Meet B')$$,
  'records count independent and community Cubemeets');
select results_eq(
  $$select record_type, value_cs, cubemeet_name
    from public.list_personal_records('00000000-0000-0000-0000-000000000002')$$,
  $$values ('single'::text, 900, 'Meet A'::text), ('average', 1100, 'Meet B')$$,
  'a DNF average is never a record');
select results_eq(
  $$select record_type, value_cs, cubemeet_name
    from public.list_personal_records('00000000-0000-0000-0000-000000000003')$$,
  $$values ('single'::text, 1000, 'Meet A'::text)$$,
  'an unconcluded Cubemeet does not count');
select results_eq(
  $$select record_type, value_cs, display_name, cubemeet_name
    from public.list_community_records('cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  $$values ('single'::text, 900, 'Person 2'::text, 'Meet A'::text),
    ('average', 1100, 'Person 1', 'Meet B'),
    ('average', 1100, 'Person 2', 'Meet B')$$,
  'the earlier single keeps the record and a tie in one round is shared');
select results_eq(
  $$select * from public.get_profile_statistics('00000000-0000-0000-0000-000000000001')$$,
  $$values (3, 1, 3, 11, 1)$$, 'statistics of person 1');
select results_eq(
  $$select * from public.get_profile_statistics('00000000-0000-0000-0000-000000000002')$$,
  $$values (2, 1, 2, 8, 2)$$, 'DNF is not a completed solve');
select results_eq(
  $$select * from public.get_profile_statistics('00000000-0000-0000-0000-000000000003')$$,
  $$values (1, 1, 1, 1, 0)$$, 'person 3 holds no community record');
select results_eq(
  $$select * from public.get_profile_statistics('ffffffff-ffff-ffff-ffff-ffffffffffff')$$,
  $$values (0, 0, 0, 0, 0)$$, 'someone who never competed has zeros');
select results_eq(
  $$select community_name, record_type, value_cs
    from public.list_profile_community_records('00000000-0000-0000-0000-000000000001')$$,
  $$values ('Rec Club zq'::text, 'average'::text, 1100)$$,
  'the community records of person 1');
select is(
  (select count(*) from public.list_community_records('00000000-0000-0000-0000-000000000000')),
  0::bigint, 'an unknown community has no records');
set local role anon;
select throws_ok(
  $$select * from public.list_personal_records('00000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'anon cannot read records');

select * from finish();
rollback;
