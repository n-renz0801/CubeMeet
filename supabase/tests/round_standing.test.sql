begin;

select plan(8);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_s', 'Alice', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_s', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_s', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_s', 'Frank', 'test'),
  ('11111111-1111-1111-1111-111111111111', 'gina_s', 'Gina', 'test'),
  ('22222222-2222-2222-2222-222222222222', 'hank_s', 'Hank', 'test');

select is(has_function_privilege('anon', 'public.list_round_standing(uuid)', 'execute'), false, 'anon cannot execute list_round_standing');
select is(has_function_privilege('authenticated', 'public.list_round_standing(uuid)', 'execute'), true, 'authenticated can execute list_round_standing');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.save_cubemeet(null, true, 0::smallint, 'S Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null);
select set_config('test.meet', (select id::text from public.cubemeets where name = 'S Meet'), true);
select public.add_cubemeet_events(current_setting('test.meet')::uuid, array['333']);
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select public.register_for_cubemeet(current_setting('test.meet')::uuid, array['333']::text[]);
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'ao5')::text, true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing');
select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 800, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 3, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 4, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 5, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff', 1, 'dnf');
select public.save_solve(current_setting('test.r1')::uuid, '22222222-2222-2222-2222-222222222222', 1, 'time', 700, 'none');
select public.save_solve(current_setting('test.r1')::uuid, '22222222-2222-2222-2222-222222222222', 2, 'dnf');
select public.save_solve(current_setting('test.r1')::uuid, '22222222-2222-2222-2222-222222222222', 3, 'dnf');
select public.save_solve(current_setting('test.r1')::uuid, '11111111-1111-1111-1111-111111111111', 1, 'time', 750, 'none');
select is((select string_agg(p.display_name, ',' order by s.live_rank) from public.list_round_standing(current_setting('test.r1')::uuid) s join public.profiles p on p.id = s.profile_id ), 'Erin,Hank,Gina,Carol', 'more attempts first, then average; only DNF is not placed');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 1);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_standing(current_setting('test.r1')::uuid) s join public.profiles p on p.id = s.profile_id where s.live_qualifies), 'Erin', 'top 1 has the most attempts');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 2);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_standing(current_setting('test.r1')::uuid) s join public.profiles p on p.id = s.profile_id where s.live_qualifies), 'Erin,Hank', 'an unfinished person can qualify live');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_percent', 50);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_standing(current_setting('test.r1')::uuid) s join public.profiles p on p.id = s.profile_id where s.live_qualifies), 'Erin,Hank', 'percent of those placed');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'all', null);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_standing(current_setting('test.r1')::uuid) s join public.profiles p on p.id = s.profile_id where s.live_qualifies), 'Carol,Erin,Gina,Hank', 'all with a time');
select is((select qualifies from public.list_round_advancement(current_setting('test.r1')::uuid) where profile_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'), true, 'advancement counts incomplete results too');

select * from finish();
rollback;
