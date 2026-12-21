begin;

select plan(50);

-- Alice (creator), Frank (stranger) and nine people numbered 1 to 9 (the last digit of the id).
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rr', 'Alice', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_rr', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'rr_p' || g, 'Person ' || g, 'test'
from generate_series(1, 9) as g;

select is(
  has_function_privilege('anon', 'public.list_round_results(uuid)', 'execute'),
  false, 'anon cannot execute list_round_results');
select is(
  has_function_privilege('authenticated', 'public.list_round_results(uuid)', 'execute'),
  true, 'authenticated can execute list_round_results');

-- Alice publishes a Cubemeet with 3x3
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Rr Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice publishes a Cubemeet');
select set_config('test.meet',
  (select id::text from public.cubemeets where name = 'Rr Meet'), true);
select lives_ok(
  $$select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333'])$$,
  'alice adds 3x3');

-- The nine people are registered for 3x3 (direct inserts as the owner)
reset role;
insert into public.cubemeet_participants (cubemeet_id, profile_id)
select current_setting('test.meet')::uuid, ('00000000-0000-0000-0000-00000000000' || g)::uuid
from generate_series(1, 9) as g;
insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
select current_setting('test.meet')::uuid, ('00000000-0000-0000-0000-00000000000' || g)::uuid, '333'
from generate_series(1, 9) as g;

-- Four rounds: Average of 5 (everyone joins), Mean of 3, Best of 3, Best of 1
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'mo3')::text, true);
select set_config('test.r3', public.add_round(current_setting('test.meet')::uuid, '333', 'bo3')::text, true);
select set_config('test.r4', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
reset role;
insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
select rid, ('00000000-0000-0000-0000-00000000000' || g)::uuid, current_setting('test.meet')::uuid, '333'
from (values (current_setting('test.r2')::uuid, 1), (current_setting('test.r2')::uuid, 2),
             (current_setting('test.r2')::uuid, 3),
             (current_setting('test.r3')::uuid, 1), (current_setting('test.r3')::uuid, 2),
             (current_setting('test.r3')::uuid, 3), (current_setting('test.r3')::uuid, 4),
             (current_setting('test.r4')::uuid, 1)) as v(rid, g);

-- Average of 5 (round 1). Person 1: plain. 2: one +2 and a rounding case. 3: one DNF, better best.
-- 4: two DNF. 5: three attempts only. 6: nothing. 7: same as person 1. 8: ten minutes or more.
-- 9: five DNS.
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
select current_setting('test.r1')::uuid, ('00000000-0000-0000-0000-00000000000' || v.pid)::uuid,
       v.att, v.kind, v.cs, v.pen
from (values
  (1, 1, 'time', 1000, 'none'), (1, 2, 'time', 1100, 'none'), (1, 3, 'time', 1200, 'none'),
  (1, 4, 'time', 1300, 'none'), (1, 5, 'time', 1400, 'none'),
  (7, 1, 'time', 1000, 'none'), (7, 2, 'time', 1100, 'none'), (7, 3, 'time', 1200, 'none'),
  (7, 4, 'time', 1300, 'none'), (7, 5, 'time', 1400, 'none'),
  (2, 1, 'time', 1000, 'plus2'), (2, 2, 'time', 1100, 'none'), (2, 3, 'time', 1200, 'none'),
  (2, 4, 'time', 1300, 'none'), (2, 5, 'time', 1400, 'none'),
  (3, 1, 'time', 900, 'none'), (3, 2, 'time', 1100, 'none'), (3, 3, 'time', 1200, 'none'),
  (3, 4, 'time', 1300, 'none'), (3, 5, 'dnf', null, 'none'),
  (4, 1, 'time', 1000, 'none'), (4, 2, 'dnf', null, 'none'), (4, 3, 'time', 1200, 'none'),
  (4, 4, 'dnf', null, 'none'), (4, 5, 'time', 1400, 'none'),
  (5, 1, 'time', 1300, 'none'), (5, 2, 'time', 1200, 'none'), (5, 3, 'time', 1400, 'none'),
  (8, 1, 'time', 59000, 'none'), (8, 2, 'time', 60050, 'none'), (8, 3, 'time', 60100, 'none'),
  (8, 4, 'time', 60100, 'none'), (8, 5, 'time', 61000, 'none'),
  (9, 1, 'dns', null, 'none'), (9, 2, 'dns', null, 'none'), (9, 3, 'dns', null, 'none'),
  (9, 4, 'dns', null, 'none'), (9, 5, 'dns', null, 'none')
) as v(pid, att, kind, cs, pen);

-- Mean of 3 (round 2): person 1 mean, person 2 with a DNF, person 3 incomplete
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
select current_setting('test.r2')::uuid, ('00000000-0000-0000-0000-00000000000' || v.pid)::uuid,
       v.att, v.kind, v.cs, v.pen
from (values
  (1, 1, 'time', 1000, 'none'), (1, 2, 'time', 1100, 'none'), (1, 3, 'time', 1200, 'none'),
  (2, 1, 'time', 1000, 'none'), (2, 2, 'dnf', null, 'none'), (2, 3, 'time', 1200, 'none'),
  (3, 1, 'time', 1500, 'none'), (3, 2, 'time', 1600, 'none')
) as v(pid, att, kind, cs, pen);

-- Best of 3 (round 3): a tie of two, three DNF, one incomplete
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
select current_setting('test.r3')::uuid, ('00000000-0000-0000-0000-00000000000' || v.pid)::uuid,
       v.att, v.kind, v.cs, v.pen
from (values
  (1, 1, 'time', 1000, 'none'), (1, 2, 'dnf', null, 'none'), (1, 3, 'time', 1100, 'none'),
  (2, 1, 'time', 1000, 'none'), (2, 2, 'time', 2000, 'none'), (2, 3, 'time', 3000, 'none'),
  (3, 1, 'dnf', null, 'none'), (3, 2, 'dnf', null, 'none'), (3, 3, 'dnf', null, 'none'),
  (4, 1, 'time', 500, 'none')
) as v(pid, att, kind, cs, pen);

-- Best of 1 (round 4): a second attempt is kept but not counted
insert into public.cubemeet_solves (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
values
  (current_setting('test.r4')::uuid, '00000000-0000-0000-0000-000000000001', 1, 'time', 2000, 'none'),
  (current_setting('test.r4')::uuid, '00000000-0000-0000-0000-000000000001', 2, 'time', 500, 'none');

-- Person 9 has a deleted account
update public.profiles set deleted_at = now() where id = '00000000-0000-0000-0000-000000000009';

-- Reading as a stranger (everyone who can read the Cubemeet sees the results)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);

-- Average of 5
select is(
  (select count(*) from public.list_round_results(current_setting('test.r1')::uuid)),
  9::bigint, 'everyone in the round is listed');
select is(
  (select profile_id from public.list_round_results(current_setting('test.r1')::uuid) limit 1),
  '00000000-0000-0000-0000-000000000003'::uuid, 'the list starts with rank 1');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  1, 'person 3 ranks first (same average, better single)');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  2, 'person 1 ranks second');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000007'),
  2, 'person 7 shares the second rank');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  4, 'the next rank skips one (1, 2, 2, 4)');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000008'),
  5, 'a ten minute average ranks after the shorter ones');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000004'),
  6, 'a DNF average ranks last among the complete results');
select is(
  (select average_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  1200, 'the average drops the best and the worst');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  1000, 'the single is the best attempt');
select is(
  (select average_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  1233, 'a +2 is added and the average is rounded to the hundredth');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  1100, 'the +2 attempt (12.00) is not the best single');
select is(
  (select average_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  1200, 'one DNF counts as the worst attempt');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  900, 'the best single ignores the DNF');
select is(
  (select average_kind from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000004'),
  'dnf', 'two DNF make the average DNF');
select ok(
  (select average_cs is null from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000004'),
  'a DNF average has no time');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000004'),
  1000, 'a DNF average still has a best single');
select ok(
  (select result_rank is null and average_kind is null and average_cs is null
    from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000005'),
  'an incomplete result has no rank and a blank average');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000005'),
  1200, 'an incomplete result shows its best single');
select is(
  (select submitted * 10 + required from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000005'),
  35, 'three of five attempts are submitted');
select ok(
  (select result_rank is null and single_cs is null and submitted = 0
    from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000006'),
  'a person with no solves is listed without a result');
select is(
  (select attempts from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000006'),
  '[]'::jsonb, 'and has no attempts');
select is(
  (select jsonb_array_length(attempts) from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  5, 'the attempts are listed');
select is(
  (select average_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000008'),
  60100, 'an average of ten minutes or more is rounded to whole seconds');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000008'),
  59000, 'a single under ten minutes keeps its hundredths');
select is(
  (select ((attempts -> 1) ->> 'cs')::integer from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000008'),
  60000, 'a single of ten minutes or more is cut to whole seconds');
select ok(
  (select result_rank is null and single_cs is null
    from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000009'),
  'five DNS is no started attempt: no rank, no single');
select is(
  (select display_name from public.list_round_results(current_setting('test.r1')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000009'),
  'Deleted User', 'a deleted account shows as Deleted User');

-- Mean of 3
select is(
  (select average_cs from public.list_round_results(current_setting('test.r2')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  1100, 'a mean of three');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r2')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  1, 'the mean ranks first');
select is(
  (select average_kind from public.list_round_results(current_setting('test.r2')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  'dnf', 'one DNF makes the mean DNF');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r2')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  2, 'a DNF mean ranks after the others');
select ok(
  (select result_rank is null and average_kind is null
    from public.list_round_results(current_setting('test.r2')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  'an incomplete mean has no rank');

-- Best of 3
select is(
  (select result_rank from public.list_round_results(current_setting('test.r3')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000001'),
  1, 'best of three: the best single ranks first');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r3')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  1, 'the same best single shares the rank');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r3')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  3, 'three DNF still rank, last');
select ok(
  (select single_cs is null and average_kind is null
    from public.list_round_results(current_setting('test.r3')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000003'),
  'three DNF have no single and no average');
select ok(
  (select result_rank is null and single_cs = 500
    from public.list_round_results(current_setting('test.r3')::uuid)
    where profile_id = '00000000-0000-0000-0000-000000000004'),
  'an incomplete best of three is listed without a rank');

-- Extra attempts are kept but not counted; a format change counts them
select is(
  (select single_cs from public.list_round_results(current_setting('test.r4')::uuid)),
  2000, 'best of 1 counts only the first attempt');
select is(
  (select jsonb_array_length(attempts) from public.list_round_results(current_setting('test.r4')::uuid)),
  2, 'the extra attempt is kept');
select is(
  ((select attempts from public.list_round_results(current_setting('test.r4')::uuid)) -> 1 ->> 'counted'),
  'false', 'and marked as not counted');
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.change_round_format(current_setting('test.r4')::uuid, 'bo2')$$,
  'alice changes the round to Best of 2');
select is(
  (select single_cs from public.list_round_results(current_setting('test.r4')::uuid)),
  500, 'the second attempt now counts');
select is(
  (select result_rank from public.list_round_results(current_setting('test.r4')::uuid)),
  1, 'and the result is ranked');

-- Rounds that do not exist or cannot be read
select is(
  (select count(*) from public.list_round_results('00000000-0000-0000-0000-000000000000')),
  0::bigint, 'an unknown round has no results');
set local role anon;
select throws_ok(
  $$select * from public.list_round_results('00000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon cannot read results');

select * from finish();
rollback;
