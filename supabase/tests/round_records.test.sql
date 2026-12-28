begin;

select plan(11);

-- D8: PR and crown marks. alice organizes and owns the community, bob and carol take part.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_rr', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_rr', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_rr', 'Carol', 'test');

-- Short names for the steps below. `person` is the first letter of a name.
create function pg_temp.id(person text) returns uuid language sql immutable as $$
  select (repeat(person, 8) || '-' || repeat(person, 4) || '-' || repeat(person, 4) || '-'
    || repeat(person, 4) || '-' || repeat(person, 12))::uuid
$$;
create function pg_temp.be(person text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(person), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.meet() returns uuid language sql as $$
  select current_setting('test.meet')::uuid
$$;
create function pg_temp.round(number integer, event text default '333') returns uuid
language sql as $$
  select id from public.cubemeet_rounds
  where cubemeet_id = pg_temp.meet() and event_code = event and round_number = number
$$;
create function pg_temp.status(number integer, event text default '333') returns text
language sql as $$
  select status from public.cubemeet_rounds where id = pg_temp.round(number, event)
$$;
create function pg_temp.ended(event text default '333') returns boolean language sql as $$
  select is_ended from public.list_cubemeet_events(pg_temp.meet()) where code = event
$$;
create function pg_temp.solve(number integer, person text, attempt integer, event text default '333')
returns void language sql as $$
  select public.save_solve(pg_temp.round(number, event), pg_temp.id(person), attempt, 'time', 1000)
$$;
create function pg_temp.time_(number integer, person text, attempt integer, cs integer, event text default '333')
returns void language sql as $$
  select public.save_solve(pg_temp.round(number, event), pg_temp.id(person), attempt, 'time', cs)
$$;
create function pg_temp.who(number integer, event text default '333') returns text language sql as $$
  select string_agg(left(profile_id::text, 1), '' order by profile_id)
  from public.cubemeet_round_entries where round_id = pg_temp.round(number, event)
$$;
create function pg_temp.ids(people text) returns uuid[] language sql as $$
  select array_agg(pg_temp.id(x)) from regexp_split_to_table(people, '') x
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.be('a');
select set_config('test.club', public.create_community('Club rr', null, 'open')::text, true);
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'One Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', current_setting('test.club')::uuid)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'mo3');
select public.add_round(pg_temp.meet(), '333', 'bo2');
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.time_(1, p, n, 1000 + 100 * n) from unnest(array['a', 'b']) p, generate_series(1, 3) n;
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), null, 'a first result ever gets no mark');
select public.start_next_round(pg_temp.round(1), pg_temp.ids('ab'));
select pg_temp.time_(2, 'a', 1, 1100);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(2))), null, 'an equal time gets none');
select pg_temp.time_(2, 'a', 2, 1050);
select pg_temp.time_(2, 'b', 1, 1090);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(2))), 'a:single:2:1050:community b:single:1:1090:personal', 'better than round 1: the crown for the best, PR for the other');
select pg_temp.time_(2, 'b', 2, 1050);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(2))), 'a:single:2:1050:community b:single:2:1050:community', 'equal in one round share the crown');
select public.conclude_cubemeet(pg_temp.meet());
select set_config('test.first', pg_temp.meet()::text, true);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(2))), 'a:single:2:1050:community b:single:2:1050:community', 'the marks stay when the Cubemeet is finished');
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'Two Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', current_setting('test.club')::uuid)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('c');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'mo3');
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.time_(1, 'a', 1, 1000);
select pg_temp.time_(1, 'a', 2, 1000);
select pg_temp.time_(1, 'b', 1, 1040);
select pg_temp.time_(1, 'c', 1, 1060);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), 'a:single:1:1000:community b:single:1:1040:personal', 'compared with the finished Cubemeet; an equal second solve and a newcomer get none');
select pg_temp.time_(1, 'a', 3, 1300);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), 'a:single:1:1000:community b:single:1:1040:personal a:average:-:1100:community', 'an average gets its own mark');
select pg_temp.time_(1, 'c', 1, 990);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), 'c:single:1:990:community a:single:1:1000:personal b:single:1:1040:personal a:average:-:1100:community', 'a newcomer can take the community record');
select public.save_solve(pg_temp.round(1), pg_temp.id('c'), 1, 'time', 990, 'plus2');
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), 'a:single:1:1000:community b:single:1:1040:personal a:average:-:1100:community', 'a penalty takes it back');
select pg_temp.be('a');
select set_config('test.meet', public.save_cubemeet(null, true, 0::smallint, 'Three Meet', null, 'none',
  null, null, null, null, null, null, null, null, null, 'UTC', null)::text, true);
select public.add_cubemeet_events(pg_temp.meet(), array['333']);
select pg_temp.be('a');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('b');
select public.register_for_cubemeet(pg_temp.meet(), array['333']::text[]);
select pg_temp.be('a');
select public.add_round(pg_temp.meet(), '333', 'bo1');
select public.start_cubemeet(pg_temp.meet());
select public.set_round_status(pg_temp.round(1), 'ongoing');
select pg_temp.time_(1, 'a', 1, 1000);
select is((select string_agg(left(profile_id::text, 1) || ':' || record_type || ':' || coalesce(attempt_number::text, '-') || ':' || value_cs || ':' || mark, ' ' order by (record_type = 'average'), value_cs, profile_id) from public.list_round_records(pg_temp.round(1))), 'a:single:1:1000:personal', 'without a community there is no crown, and a live Cubemeet elsewhere does not count');
select is(has_function_privilege('anon', 'public.list_round_records(uuid)', 'execute'), false, 'visitors see no marks');

select * from finish();
rollback;
