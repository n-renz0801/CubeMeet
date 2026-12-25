begin;

select plan(40);

insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_q', 'Alice', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_q', 'Carol', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_q', 'Erin', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_q', 'Frank', 'test'),
  ('11111111-1111-1111-1111-111111111111', 'gina_q', 'Gina', 'test'),
  ('22222222-2222-2222-2222-222222222222', 'hank_q', 'Hank', 'test');

select is(has_function_privilege('anon', 'public.set_round_qualification(uuid, text, integer)', 'execute'), false, 'anon cannot execute set_round_qualification');
select is(has_function_privilege('authenticated', 'public.set_round_qualification(uuid, text, integer)', 'execute'), true, 'authenticated can execute set_round_qualification');
select is(has_function_privilege('anon', 'public.confirm_advancement(uuid, uuid[])', 'execute'), false, 'anon cannot execute confirm_advancement');
select is(has_function_privilege('authenticated', 'public.confirm_advancement(uuid, uuid[])', 'execute'), true, 'authenticated can execute confirm_advancement');
select is(has_function_privilege('anon', 'public.list_round_advancement(uuid)', 'execute'), false, 'anon cannot execute list_round_advancement');
select is(has_function_privilege('authenticated', 'public.list_round_advancement(uuid)', 'execute'), true, 'authenticated can execute list_round_advancement');
select is(has_table_privilege('authenticated', 'public.cubemeet_round_overrides', 'insert,update,delete'), false, 'overrides are read-only for the app');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.save_cubemeet(null, true, 0::smallint, 'Q Meet', null, 'none', null, null, null, null, null, null, null, null, null, 'UTC', null);
select set_config('test.meet', (select id::text from public.cubemeets where name = 'Q Meet'), true);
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
select set_config('test.r1', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select public.start_cubemeet(current_setting('test.meet')::uuid);
select public.set_round_status(current_setting('test.r1')::uuid, 'ongoing');
select public.save_solve(current_setting('test.r1')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'time', 1000, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 1100, 'none');
select public.save_solve(current_setting('test.r1')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff', 1, 'time', 1100, 'none');
select public.save_solve(current_setting('test.r1')::uuid, '11111111-1111-1111-1111-111111111111', 1, 'dnf');
select is((select qualify_method from public.list_cubemeet_rounds(current_setting('test.meet')::uuid) where round_number = 1), 'all', 'the default rule is all');
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol,Erin,Frank', 'all leaves out only DNF and no result');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 2);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol,Erin,Frank', 'a tie at the cutoff all qualifies');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 1);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol', 'top 1');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_percent', 50);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol', 'percent rounds down');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_percent', 10);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol', 'percent keeps at least 1');
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_percent', 100);
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.qualifies), 'Carol,Erin,Frank', '100 percent is every eligible person');
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 0)$$, 'P0001', 'invalid_qualification', 'top 0 is refused');
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_percent', 101)$$, 'P0001', 'invalid_qualification', 'over 100 percent is refused');
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n')$$, 'P0001', 'invalid_qualification', 'top N needs a number');
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'best')$$, 'P0001', 'invalid_qualification', 'an unknown rule is refused');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'all')$$, 'P0001', 'cubemeet_not_found', 'a participant cannot set the rule');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select public.set_round_qualification(current_setting('test.r1')::uuid, 'top_n', 2);
select throws_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc']::uuid[])$$, 'P0001', 'round_not_completed', 'confirm needs a completed round');
select public.set_round_status(current_setting('test.r1')::uuid, 'completed');
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc']::uuid[])$$, 'P0001', 'cubemeet_not_found', 'a participant cannot confirm');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa']::uuid[])$$, 'P0001', 'not_in_round', 'only people of the round can be picked');
select throws_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, null)$$, 'P0001', 'invalid_list', 'a missing list is refused');
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.cubemeet_round_entries e join public.profiles p on p.id = e.profile_id where e.round_id = current_setting('test.r2')::uuid), null::text, 'refused confirms add nobody');
select lives_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222']::uuid[])$$, 'an organizer confirms');
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.cubemeet_round_entries e join public.profiles p on p.id = e.profile_id where e.round_id = current_setting('test.r2')::uuid), 'Carol,Erin,Hank', 'the next round holds the confirmed list');
select is((select string_agg(p.display_name || ':' || e.source, ',' order by p.display_name) from public.cubemeet_round_entries e join public.profiles p on p.id = e.profile_id where e.round_id = current_setting('test.r2')::uuid), 'Carol:qualified,Erin:qualified,Hank:manual', 'sources are recorded');
select is((select string_agg(p.display_name || ':' || o.kind, ',' order by p.display_name) from public.cubemeet_round_overrides o join public.profiles p on p.id = o.profile_id where o.round_id = current_setting('test.r1')::uuid), 'Frank:exclude,Hank:include', 'differences from the rule are overrides');
select is((select advancement_confirmed_at is not null from public.cubemeet_rounds where id = current_setting('test.r1')::uuid), true, 'the confirmation time is kept');
reset role;
select is((select count(*) from public.notifications where type = 'advanced_to_round' and round_number = 2), 3::bigint, 'the three advanced people are notified');
set local role authenticated;
select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222']::uuid[]);
reset role;
select is((select count(*) from public.notifications where type = 'advanced_to_round' and round_number = 2), 3::bigint, 'confirming again notifies nobody twice');
set local role authenticated;
select public.set_round_status(current_setting('test.r2')::uuid, 'ongoing');
select public.save_solve(current_setting('test.r2')::uuid, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'time', 900, 'none');
select is((select next_solves from public.list_round_advancement(current_setting('test.r1')::uuid) where profile_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'), 1, 'the solves at risk are counted');
select lives_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222']::uuid[])$$, 'a person can be taken out again');
select is((select count(*) from public.cubemeet_solves where round_id = current_setting('test.r2')::uuid), 0::bigint, 'their solves in the next round are deleted');
select public.remove_round_entry(current_setting('test.r2')::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc');
select public.add_round_entry(current_setting('test.r2')::uuid, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
select is((select string_agg(p.display_name || ':' || o.kind, ',' order by p.display_name) from public.cubemeet_round_overrides o join public.profiles p on p.id = o.profile_id where o.round_id = current_setting('test.r1')::uuid), 'Carol:exclude,Erin:exclude,Frank:include,Hank:include', 'manual changes are remembered');
select is((select string_agg(p.display_name, ',' order by p.display_name) from public.list_round_advancement(current_setting('test.r1')::uuid) a join public.profiles p on p.id = a.profile_id where a.suggested), 'Frank,Hank', 'suggestions follow the overrides');
select public.set_round_status(current_setting('test.r2')::uuid, 'completed');
select throws_ok($$select public.confirm_advancement(current_setting('test.r2')::uuid, '{}'::uuid[])$$, 'P0001', 'no_next_round', 'the last round has nowhere to advance to');
select public.remove_round(current_setting('test.r2')::uuid);
select set_config('test.r2', public.add_round(current_setting('test.meet')::uuid, '333', 'bo1')::text, true);
select is((select advancement_confirmed_at from public.cubemeet_rounds where id = current_setting('test.r1')::uuid), null::timestamptz, 'a new next round is not confirmed');
select public.set_round_status(current_setting('test.r2')::uuid, 'completed');
select public.end_event(current_setting('test.meet')::uuid, '333');
select throws_ok($$select public.confirm_advancement(current_setting('test.r1')::uuid, array['cccccccc-cccc-cccc-cccc-cccccccccccc']::uuid[])$$, 'P0001', 'event_ended', 'an ended event cannot advance');
select throws_ok($$select public.set_round_qualification(current_setting('test.r1')::uuid, 'all')$$, 'P0001', 'event_ended', 'an ended event keeps its rules');

select * from finish();
rollback;
