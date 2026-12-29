begin;

select plan(24);

-- D12: the list searches the place too, and returns what its rows show.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_pl', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_pl', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_pl', 'Carol', 'test');

select is(has_function_privilege('anon',
  'public.list_cubemeets(text, text, integer, integer, boolean, uuid)', 'execute'),
  false, 'anon cannot execute list_cubemeets');
select is(has_function_privilege('authenticated',
  'public.list_cubemeets(text, text, integer, integer, boolean, uuid)', 'execute'),
  true, 'authenticated can execute list_cubemeets');

-- Every name starts with "Pz" or the place holds "Pz", so the searches ignore other data.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Pz Mall Meet', null, 'physical', 'Pzvenue Mall', 'Pzcity 100%', 'Pzhidden stairs', null, null, '2027-05-01', '09:00', '2027-05-01', '17:00', 'UTC', null)$$,
  'alice publishes one with a place');
select lives_ok(
  $$select public.save_cubemeet(null, true, 0::smallint, 'Pz Online Meet', null, 'online', null, null, null, 'Discord', 'https://example.com/pzlink', '2027-06-01', '09:00', '2027-06-01', '17:00', 'UTC', null)$$,
  'alice publishes one online');
select lives_ok(
  $$select public.save_cubemeet(null, false, 0::smallint, 'Pz Draft', null, 'physical', 'Pzvenue Hall', 'Pzcity', null, null, null, null, null, null, null, 'UTC', null)$$,
  'alice saves a draft with the same place');

select is((select array_agg(name) from public.list_cubemeets(p_search => 'pz mall')),
  array['Pz Mall Meet']::text[], 'the search finds a name');
select is((select array_agg(name) from public.list_cubemeets(p_search => 'PZVENUE')),
  array['Pz Mall Meet']::text[], 'the search finds a venue, in any case, and no draft');
select is((select array_agg(name) from public.list_cubemeets(p_search => 'pzcity')),
  array['Pz Mall Meet']::text[], 'the search finds an address');
select is((select array_agg(name) from public.list_cubemeets(p_search => 'pzcity 100%')),
  array['Pz Mall Meet']::text[], 'a percent sign is a plain character');
select is((select count(*)::int from public.list_cubemeets(p_search => 'pz%city')),
  0, 'a percent sign is not a wildcard');
select is((select count(*)::int from public.list_cubemeets(p_search => 'pz_enue')),
  0, 'an underscore is not a wildcard');
select is((select count(*)::int from public.list_cubemeets(p_search => 'pzhidden')),
  0, 'the search does not look in how to find the place');
select is((select count(*)::int from public.list_cubemeets(p_search => 'pzlink')),
  0, 'the search does not look in the link');

select results_eq(
  $$select venue, address, capacity, is_registered, is_organizer, joining
    from public.list_cubemeets(p_search => 'Pz Mall')$$,
  $$values ('Pzvenue Mall', 'Pzcity 100%', null::int, false, true, 'open')$$,
  'the creator organizes and is not in it');

-- Bob joins, Carol helps to run it
select set_config('test.mall',
  (select id::text from public.cubemeets where name = 'Pz Mall Meet'), true);
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok($$select public.register_for_cubemeet(current_setting('test.mall')::uuid)$$,
  'bob joins');
select results_eq(
  $$select is_registered, is_organizer, going_count from public.list_cubemeets(p_search => 'Pz Mall')$$,
  $$values (true, false, 1)$$, 'bob is in it and does not organize');
reset role;
insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
  select id, 'cccccccc-cccc-cccc-cccc-cccccccccccc', creator_id from public.cubemeets
  where name = 'Pz Mall Meet';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select results_eq(
  $$select is_registered, is_organizer from public.list_cubemeets(p_search => 'Pz Mall')$$,
  $$values (false, true)$$, 'an appointed organizer organizes');

-- The joining state in every case, and always the same as the function that decides it
reset role;
update public.cubemeets set registration_capacity = 1 where name = 'Pz Mall Meet';
select results_eq(
  $$select capacity, joining from public.list_cubemeets(p_search => 'Pz Mall')$$,
  $$values (1, 'full')$$, 'full');
update public.cubemeets set registration_capacity = null, registration_deadline = now() - interval '1 day'
  where name = 'Pz Mall Meet';
select is((select joining from public.list_cubemeets(p_search => 'Pz Mall')),
  'deadline_passed', 'the deadline has passed');
update public.cubemeets set registration_override = 'open' where name = 'Pz Mall Meet';
select is((select joining from public.list_cubemeets(p_search => 'Pz Mall')),
  'open', 'reopened by hand after the deadline');
update public.cubemeets set registration_override = 'closed' where name = 'Pz Mall Meet';
select is((select joining from public.list_cubemeets(p_search => 'Pz Mall')),
  'closed', 'closed by hand');
update public.cubemeets set status = 'concluded' where name = 'Pz Online Meet';
select is((select joining from public.list_cubemeets(p_search => 'Pz Online')),
  'concluded', 'finished');
select is(
  (select count(*)::int
   from (values ('upcoming'), ('ongoing'), ('concluded')) s(status)
   cross join (values (null), ('open'), ('closed')) o(override)
   cross join (values (null::timestamptz), (now() - interval '1 day'), (now() + interval '1 day')) d(deadline)
   cross join (values (null::int), (1), (5)) k(capacity)
   where public.cubemeet_registration_state(s.status, o.override, d.deadline, k.capacity, 1) is null),
  0, 'the deciding function answers every case');
select is(
  (select count(*)::int from public.list_cubemeets(p_search => 'Pz') l
   join public.cubemeets c on c.id = l.id
   where l.joining is distinct from public.cubemeet_registration_state(c.status,
     c.registration_override, c.registration_deadline, c.registration_capacity, l.going_count)),
  0, 'the list agrees with the deciding function');

select * from finish();
rollback;
