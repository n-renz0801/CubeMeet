begin;

select plan(12);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_p', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_p', 'Bob', 'test');

-- Shortens the calls below.
create function pg_temp.save(p_id uuid, p_publish boolean, p_name text, p_events jsonb)
returns uuid language sql as $$
  select public.save_cubemeet_plan(p_id, p_publish, 1::smallint, p_name, null, 'none', null, null,
    null, null, null, null, null, null, null, 'UTC', null, p_events)
$$;

select is(has_function_privilege('anon',
  'public.save_cubemeet_plan(uuid,boolean,smallint,text,text,text,text,text,text,text,text,date,time,date,time,text,uuid,jsonb)',
  'execute'), false, 'anon cannot execute save_cubemeet_plan');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select set_config('test.plan', pg_temp.save(null, false, 'Plan One',
  '[{"code":"333","formats":["ao5","bo3"]},{"code":"222","formats":["ao5"]}]')::text, true);
select is((select count(*) from public.cubemeet_events
  where cubemeet_id = current_setting('test.plan')::uuid), 2::bigint, 'the draft has two events');
select is((select count(*) from public.cubemeet_rounds
  where cubemeet_id = current_setting('test.plan')::uuid), 3::bigint, 'the draft has three rounds');
select is((select solve_format from public.cubemeet_rounds
  where cubemeet_id = current_setting('test.plan')::uuid and event_code = '333'
    and round_number = 2), 'bo3', 'rounds are numbered in order');

select throws_ok(
  $$select pg_temp.save(null, false, 'Bad Event', '[{"code":"nope","formats":["ao5"]}]')$$,
  'P0001', 'invalid_events', 'an unknown event is refused');
select throws_ok(
  $$select pg_temp.save(null, false, 'Bad Format', '[{"code":"333","formats":["ao9"]}]')$$,
  'P0001', 'invalid_format', 'an unknown format is refused');
select is((select count(*) from public.cubemeets where name in ('Bad Event', 'Bad Format')),
  0::bigint, 'a refused save leaves nothing behind');

select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select throws_ok(
  $$select pg_temp.save(current_setting('test.plan')::uuid, false, 'Taken', '[]')$$,
  'P0001', 'draft_not_found', 'bob cannot save alice draft');

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select pg_temp.save(current_setting('test.plan')::uuid, true, 'Plan One',
    '[{"code":"222","formats":["bo1"]}]')$$, 'alice publishes the draft');
select is((select count(*) from public.cubemeet_events
  where cubemeet_id = current_setting('test.plan')::uuid), 1::bigint, 'the events were replaced');
select is((select count(*) from public.cubemeet_rounds
  where cubemeet_id = current_setting('test.plan')::uuid), 1::bigint, 'the rounds were replaced');
select throws_ok(
  $$select pg_temp.save(current_setting('test.plan')::uuid, false, 'Again', '[]')$$,
  'P0001', 'draft_not_found', 'a published Cubemeet cannot be saved this way');

select * from finish();
rollback;
