begin;

select plan(11);

-- Alice (creator and community owner), Frank (stranger) and three competitors.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rec', 'Alice', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_rec', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'rec_p' || g, 'Person ' || g, 'test'
from generate_series(1, 3) as g;
insert into public.communities (id, owner_id, name) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Rec Club zq');

select is(has_function_privilege('anon', 'public.list_profile_results(uuid)', 'execute'),
  false, 'anon cannot execute list_profile_results');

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

select set_config('test.a', pg_temp.meet('Meet A', '2026-01-10', 'cccccccc-cccc-cccc-cccc-cccccccccccc', array[1, 2, 3], 'ao5')::text,
  true);
select set_config('test.b', pg_temp.meet('Meet B', '2026-02-10', null, array[1, 2], 'ao5')::text, true);
select set_config('test.c', pg_temp.meet('Meet C', '2026-03-10', null, array[1, 2], 'bo3')::text, true);
select set_config('test.d', pg_temp.meet('Meet D', '2026-04-10', 'cccccccc-cccc-cccc-cccc-cccccccccccc', array[1], 'bo1')::text, true);

select pg_temp.solves(current_setting('test.a')::uuid, 1, array[1000, 1100, 1200, 1300, 1400]);
select pg_temp.solves(current_setting('test.a')::uuid, 2, array[900, null, null, 1500, 1600]);
select pg_temp.solves(current_setting('test.a')::uuid, 3, array[1000]);
select pg_temp.solves(current_setting('test.b')::uuid, 1, array[1000, 1100, 1100, 1100, 1300]);
select pg_temp.solves(current_setting('test.b')::uuid, 2, array[1000, 1000, 1000, 1000, 1000]);
select pg_temp.solves(current_setting('test.c')::uuid, 1, array[1200, 950, 950]);
select pg_temp.solves(current_setting('test.d')::uuid, 1, array[100]);

-- A second round in Meet A, for person 1 only.
select set_config('test.a2', public.add_round(
  (select cubemeet_id from public.cubemeet_rounds where id = current_setting('test.a')::uuid),
  '333', 'ao5')::text, true);
insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
select id, '00000000-0000-0000-0000-000000000001', cubemeet_id, '333'
from public.cubemeet_rounds where id = current_setting('test.a2')::uuid;
select pg_temp.solves(current_setting('test.a2')::uuid, 1, array[990, 1150, 1150, 1150, 1500]);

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

create temp view p1 as
  select * from public.list_profile_results('00000000-0000-0000-0000-000000000001');

select results_eq(
  $$select cubemeet_name, round_number::int, is_last_round from p1$$,
  $$values ('Meet C'::text, 1, true), ('Meet B', 1, true), ('Meet A', 2, true), ('Meet A', 1, false)$$,
  'newest finished Cubemeet first, its last round first, an unfinished one left out');
select results_eq(
  $$select place, single_cs, average_cs from p1$$,
  $$values (1, 950, null::int), (2, 1000, 1100), (1, 990, 1150), (1, 1000, 1200)$$,
  'the place, the best solve and the average of every round');
select results_eq(
  $$select single_pr_attempt::int from p1$$,
  $$values (2), (null), (1), (null)$$,
  'the solve that was a personal best, the first of two equal ones, never a first result');
select results_eq(
  $$select average_pr from p1$$,
  $$values (false), (true), (true), (false)$$,
  'an average is marked when it beat everything before it');
select results_eq(
  $$select solve_format, start_date, event_name from p1 limit 1$$,
  $$select 'bo3'::text, date '2026-03-10', name from public.event_catalog where code = '333'$$,
  'the format, the date and the event come along');
select is((select jsonb_array_length(attempts) from p1 limit 1), 3, 'all solves come along');
select results_eq(
  $$select cubemeet_name, average_kind, average_cs, average_pr
    from public.list_profile_results('00000000-0000-0000-0000-000000000002')$$,
  $$values ('Meet B'::text, 'time'::text, 1000, false), ('Meet A', 'dnf', null, false)$$,
  'a round without a time is left out, a DNF average has no time to compare with');
select results_eq(
  $$select place, single_cs
    from public.list_profile_results('00000000-0000-0000-0000-000000000003')$$,
  $$values (null::int, 1000)$$, 'no place without every attempt');
select is(
  (select count(*) from public.list_profile_results('ffffffff-ffff-ffff-ffff-ffffffffffff')),
  0::bigint, 'someone who never competed has none');
set local role anon;
select throws_ok(
  $$select * from public.list_profile_results('00000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'anon cannot read results');

select * from finish();
rollback;
