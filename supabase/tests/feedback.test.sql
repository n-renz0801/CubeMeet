begin;

select plan(14);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_fb', 'Alice', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_fb', 'Frank', 'test');
insert into storage.objects (bucket_id, name) values
  ('feedback', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/shot-0001.jpg'),
  ('feedback', 'ffffffff-ffff-ffff-ffff-ffffffffffff/shot-0002.jpg');

select is((select public from storage.buckets where id = 'feedback'), false,
  'the bucket is private');
select is(has_function_privilege('anon',
  'public.submit_feedback(text, text, text, text, text[])', 'execute'),
  false, 'anon cannot submit feedback');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select matches(
  public.submit_feedback('bug', '  Timer stops  ', 'It stopped.', '  ',
    array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/shot-0001.jpg']),
  '^FB-[0-9]{6,}$', 'returns a reference number');
select throws_ok($$select public.submit_feedback('other', 'T', 'D')$$,
  'P0001', 'invalid_category', 'unknown category');
select throws_ok($$select public.submit_feedback('bug', '   ', 'D')$$,
  'P0001', 'invalid_title', 'blank title');
select throws_ok($$select public.submit_feedback('bug', 'T', '')$$,
  'P0001', 'invalid_description', 'blank description');
select throws_ok(
  $$select public.submit_feedback('bug', 'T', 'D', null,
    array['ffffffff-ffff-ffff-ffff-ffffffffffff/shot-0002.jpg'])$$,
  'P0001', 'invalid_screenshots', 'another person''s file is refused');
select throws_ok(
  $$select public.submit_feedback('bug', 'T', 'D', null,
    array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/missing-01.jpg'])$$,
  'P0001', 'invalid_screenshots', 'a file that was not uploaded is refused');
select throws_ok($$select * from public.feedback$$,
  '42501', null, 'the table cannot be read from the app');

select public.submit_feedback('feature', 'T' || n, 'D') from generate_series(2, 10) as n;
select throws_ok($$select public.submit_feedback('bug', 'T', 'D')$$,
  'P0001', 'rate_limited', 'the eleventh in a day is refused');

reset role;

select results_eq(
  $$select title, extra_info, cardinality(screenshot_paths) from public.feedback
    where category = 'bug'$$,
  $$values ('Timer stops'::text, null::text, 1)$$, 'the text is trimmed and saved');

select lives_ok(
  $$select public.delete_account_data('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'the account can be deleted');
select results_eq(
  $$select count(*), sum(cardinality(screenshot_paths))::bigint from public.feedback
    where profile_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  $$values (10::bigint, 0::bigint)$$, 'the text is kept and the screenshot links are dropped');

set local role authenticated;
select throws_ok($$select public.submit_feedback('bug', 'T', 'D')$$,
  'P0001', 'not_signed_in', 'a deleted account cannot submit');

select * from finish();
rollback;
