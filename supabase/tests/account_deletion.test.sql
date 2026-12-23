begin;

select plan(18);

-- Alice (creator and community owner), Frank (owns another community) and two competitors.
-- Person 1 is the account that gets deleted.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_del', 'Alice', 'test'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'frank_del', 'Frank', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'del_p' || g, 'Person ' || g, 'test'
from generate_series(1, 2) as g;
update public.profiles
set bio = 'Hi', avatar_path = '00000000-0000-0000-0000-000000000001/avatar-test.jpg'
where id = '00000000-0000-0000-0000-000000000001';
insert into public.communities (id, owner_id, name) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Del Club zq'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Frank Club zq');

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

-- A published Cubemeet with one 3x3 round that persons 1 and 2 solved. Returns the Cubemeet id.
create function pg_temp.meet(p_name text, p_date date, p_times int)
returns uuid
language plpgsql
as $$
declare
  v_meet uuid;
  v_round uuid;
  v_person uuid;
begin
  v_meet := public.save_cubemeet(null, true, 0::smallint, p_name, null, 'none', null, null, null,
    null, null, p_date, '10:00'::time, null, null, 'UTC',
    'cccccccc-cccc-cccc-cccc-cccccccccccc');
  perform public.add_cubemeet_events(v_meet, array['333']);
  for g in 1..2 loop
    v_person := ('00000000-0000-0000-0000-00000000000' || g)::uuid;
    insert into public.cubemeet_participants (cubemeet_id, profile_id) values (v_meet, v_person);
    insert into public.cubemeet_event_registrations (cubemeet_id, profile_id, event_code)
    values (v_meet, v_person, '333');
  end loop;
  v_round := public.add_round(v_meet, '333', 'ao5');
  for g in 1..2 loop
    v_person := ('00000000-0000-0000-0000-00000000000' || g)::uuid;
    insert into public.cubemeet_round_entries (round_id, profile_id, cubemeet_id, event_code)
    values (v_round, v_person, v_meet, '333')
    on conflict do nothing;
    insert into public.cubemeet_solves
      (round_id, profile_id, attempt_number, result_kind, centiseconds, penalty)
    select v_round, v_person, n, 'time', p_times * g, 'none' from generate_series(1, 5) as n;
  end loop;
  insert into public.cubemeet_organizers (cubemeet_id, profile_id, appointed_by)
  values (v_meet, '00000000-0000-0000-0000-000000000001',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
  return v_meet;
end;
$$;

select set_config('test.done', pg_temp.meet('Done meet', '2026-01-10', 1000)::text, true);
select set_config('test.open', pg_temp.meet('Open meet', '2026-02-10', 1100)::text, true);

update public.cubemeets set status = 'concluded' where id = current_setting('test.done')::uuid;

insert into public.cubemeets (creator_id, name)
values ('00000000-0000-0000-0000-000000000001', 'My draft');
insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cubemeets', 'participant_withdrew',
  '00000000-0000-0000-0000-000000000001', current_setting('test.open')::uuid);
insert into public.cubemeet_ownership_offers (cubemeet_id, from_user_id, to_user_id, status)
values (current_setting('test.open')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '00000000-0000-0000-0000-000000000001', 'pending');

select is(has_function_privilege('anon', 'public.delete_account_data(uuid)', 'execute'),
  false, 'anon cannot execute delete_account_data');
select is(has_function_privilege('authenticated', 'public.delete_account_data(uuid)', 'execute'),
  false, 'a signed-in person cannot execute delete_account_data');

select throws_ok(
  $$select public.delete_account_data('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'P0001', 'owns_cubemeet', 'the creator of an unconcluded Cubemeet is blocked');
select throws_ok(
  $$select public.delete_account_data('ffffffff-ffff-ffff-ffff-ffffffffffff')$$,
  'P0001', 'owns_community', 'a community owner is blocked');
select throws_ok(
  $$select public.delete_account_data('99999999-9999-9999-9999-999999999999')$$,
  'P0001', 'account_not_found', 'an unknown account is refused');
select is(
  (select count(*) from public.profiles
    where id in ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ffffffff-ffff-ffff-ffff-ffffffffffff')
      and deleted_at is null),
  2::bigint, 'a blocked account is left as it was');

select is(
  public.delete_account_data('00000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-000000000001/avatar-test.jpg', 'returns the old avatar path');

select ok(
  (select username is null and display_name = 'Deleted User' and bio is null
      and avatar_path is null and deleted_at is not null
    from public.profiles where id = '00000000-0000-0000-0000-000000000001'),
  'the profile is anonymized');
select results_eq(
  $$select
      (select count(*) from public.cubemeet_participants
        where cubemeet_id = current_setting('test.open')::uuid
          and profile_id = '00000000-0000-0000-0000-000000000001'),
      (select count(*) from public.cubemeet_event_registrations
        where cubemeet_id = current_setting('test.open')::uuid
          and profile_id = '00000000-0000-0000-0000-000000000001'),
      (select count(*) from public.cubemeet_solves s
        join public.cubemeet_rounds r on r.id = s.round_id
        where r.cubemeet_id = current_setting('test.open')::uuid
          and s.profile_id = '00000000-0000-0000-0000-000000000001')$$,
  $$values (0::bigint, 0::bigint, 0::bigint)$$,
  'registration and solves in an unconcluded Cubemeet are removed');
select is(
  (select count(*) from public.cubemeet_organizers
    where cubemeet_id = current_setting('test.open')::uuid
      and profile_id = '00000000-0000-0000-0000-000000000001'),
  0::bigint, 'the organizer role in an unconcluded Cubemeet is removed');
select results_eq(
  $$select
      (select count(*) from public.cubemeet_participants
        where cubemeet_id = current_setting('test.done')::uuid
          and profile_id = '00000000-0000-0000-0000-000000000001'),
      (select count(*) from public.cubemeet_solves s
        join public.cubemeet_rounds r on r.id = s.round_id
        where r.cubemeet_id = current_setting('test.done')::uuid
          and s.profile_id = '00000000-0000-0000-0000-000000000001'),
      (select count(*) from public.cubemeet_organizers
        where cubemeet_id = current_setting('test.done')::uuid
          and profile_id = '00000000-0000-0000-0000-000000000001')$$,
  $$values (1::bigint, 5::bigint, 1::bigint)$$,
  'a concluded Cubemeet is left untouched');
select is(
  (select count(*) from public.cubemeet_solves
    where profile_id = '00000000-0000-0000-0000-000000000002'),
  10::bigint, 'the other competitor keeps every solve');
select is(
  (select count(*) from public.cubemeets
    where creator_id = '00000000-0000-0000-0000-000000000001'),
  0::bigint, 'drafts are deleted');
select is(
  (select count(*) from public.notifications
    where actor_id = '00000000-0000-0000-0000-000000000001'),
  0::bigint, 'notifications about the person are removed');
select is(
  (select status from public.cubemeet_ownership_offers
    where to_user_id = '00000000-0000-0000-0000-000000000001'),
  'withdrawn', 'a pending ownership offer is withdrawn');
select is(
  public.delete_account_data('00000000-0000-0000-0000-000000000001'),
  null, 'running it again changes nothing');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}', true);

select is(
  (select l.display_name from public.cubemeet_rounds r
    cross join lateral public.list_round_results(r.id) l
    where r.cubemeet_id = current_setting('test.done')::uuid
      and l.profile_id = '00000000-0000-0000-0000-000000000001'),
  'Deleted User', 'concluded results show Deleted User');
select results_eq(
  $$select record_type, value_cs, display_name
    from public.list_community_records('cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  $$values ('single'::text, 1000, 'Deleted User'::text), ('average', 1000, 'Deleted User')$$,
  'community records are kept');

select * from finish();
rollback;
