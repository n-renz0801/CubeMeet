begin;
select plan(10);

-- One taken name, and one name that belonged to a deleted account
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ua@example.test',
   '{"username":"taken_name","display_name":"Taken","terms_version":"test-version"}'),
  ('22222222-2222-2222-2222-222222222222', 'ub@example.test',
   '{"username":"gone_name","display_name":"Gone","terms_version":"test-version"}');

update public.profiles set username = null, deleted_at = now()
  where id = '22222222-2222-2222-2222-222222222222';

select ok(
  (select prosecdef from pg_proc where oid = 'public.username_available(text)'::regprocedure),
  'username_available runs as security definer'
);

-- Logged-out visitors (anon)
set local role anon;

select is(public.username_available('free_name'), true, 'anon: a free valid username is available');
select is(public.username_available('taken_name'), false, 'anon: a taken username is not available');
select is(public.username_available('  TAKEN_name '), false, 'anon: case and spaces do not hide a taken username');
select is(public.username_available('ab'), false, 'anon: a too-short username is not available');
select is(public.username_available('Bad Name!'), false, 'anon: a username with invalid characters is not available');
select is(public.username_available(repeat('a', 21)), false, 'anon: a too-long username is not available');
select is(public.username_available(null), false, 'anon: null is not available');
select is(public.username_available('gone_name'), true, 'anon: the username of a deleted account is free again');
reset role;

-- Logged-in person
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;
select is(public.username_available('free_name'), true, 'authenticated can also check a username');
reset role;

select * from finish();
rollback;