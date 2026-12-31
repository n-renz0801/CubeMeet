begin;

select plan(54);

-- alice makes the Cubemeets, bob organizes, carol and dave take part, erin is a stranger, frank has
-- deleted their account.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_pn', 'Alice', 'test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_pn', 'Bob', 'test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'carol_pn', 'Carol', 'test'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dave_pn', 'Dave', 'test'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin_pn', 'Erin', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', null, 'Deleted User', 'test', now());
insert into public.communities (id, owner_id, name, membership_type) values
  ('99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Private pn', 'private'),
  ('88888888-8888-8888-8888-888888888888', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Later pn', 'private');

-- `person` is the first letter of a name.
create function pg_temp.id(person text) returns uuid language sql immutable as $$
  select (repeat(person, 8) || '-' || repeat(person, 4) || '-' || repeat(person, 4) || '-'
    || repeat(person, 4) || '-' || repeat(person, 12))::uuid
$$;
create function pg_temp.be(person text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(person), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.save(p_id uuid, p_publish boolean, p_name text, p_private boolean, p_community uuid default null)
returns uuid language sql as $$
  select public.save_cubemeet_plan(p_id, p_publish, 1::smallint, p_name, null, 'physical', 'SM North', null,
    null, null, null, '2027-01-10', null, null, null, 'UTC', p_community,
    '[{"code":"333","formats":["bo1"]}]'::jsonb, 'competitive', p_private)
$$;
create function pg_temp.edit(p_id uuid, p_private boolean, p_community uuid default null)
returns uuid language sql as $$
  select public.update_cubemeet(p_id, 'pn Edited', null, 'none', null, null, null, null, null,
    null, null, null, null, 'UTC', p_community, null, p_private)
$$;
create function pg_temp.told(p_meet uuid, p_type text) returns text language sql as $$
  select coalesce(string_agg(left(user_id::text, 1), '' order by user_id), '')
  from public.notifications
  where cubemeet_id = p_meet and type = p_type
    and user_id in (select pg_temp.id(x) from unnest(array['a','b','c','d','e','f']) x)
$$;
create function pg_temp.token(n text) returns text language sql immutable as $$
  select 'ExponentPushToken[' || n || ']'
$$;

-- 1. Who hears about a new one.
select pg_temp.be('a');
select set_config('t.pub', pg_temp.save(null, true, 'pn Public', false)::text, true);
select is(pg_temp.told(current_setting('t.pub')::uuid, 'cubemeet_created'), 'bcde',
  'a new public Cubemeet tells everyone with an account, not its creator or a deleted account');
select is((select distinct actor_id from public.notifications
  where cubemeet_id = current_setting('t.pub')::uuid and type = 'cubemeet_created'), pg_temp.id('a'),
  'the creator is named');
select isnt((select announced_at from public.cubemeets where id = current_setting('t.pub')::uuid), null,
  'it is marked as announced');

select set_config('t.draft', pg_temp.save(null, false, 'pn Draft', false)::text, true);
select is(pg_temp.told(current_setting('t.draft')::uuid, 'cubemeet_created'), '', 'a draft tells nobody');
select pg_temp.save(current_setting('t.draft')::uuid, true, 'pn Draft', false);
select is(pg_temp.told(current_setting('t.draft')::uuid, 'cubemeet_created'), 'bcde',
  'publishing the draft tells everyone');

select set_config('t.priv', pg_temp.save(null, true, 'pn Private', true)::text, true);
select is(pg_temp.told(current_setting('t.priv')::uuid, 'cubemeet_created'), '', 'a private one tells nobody');
select set_config('t.privdraft', pg_temp.save(null, false, 'pn Private draft', true)::text, true);
select pg_temp.save(current_setting('t.privdraft')::uuid, true, 'pn Private draft', null);
select is(pg_temp.told(current_setting('t.privdraft')::uuid, 'cubemeet_created'), '',
  'a private draft that is published tells nobody');
select set_config('t.club',
  pg_temp.save(null, true, 'pn Club', false, '99999999-9999-9999-9999-999999999999')::text, true);
select is(pg_temp.told(current_setting('t.club')::uuid, 'cubemeet_created'), '',
  'one in a private community tells nobody');

-- 2. Going public later.
select pg_temp.edit(current_setting('t.priv')::uuid, null);
select is(pg_temp.told(current_setting('t.priv')::uuid, 'cubemeet_created'), '', 'an edit that keeps it private tells nobody');
select public.appoint_organizer(current_setting('t.priv')::uuid, pg_temp.id('b'));
select pg_temp.be('b');
select pg_temp.edit(current_setting('t.priv')::uuid, false);
select is(pg_temp.told(current_setting('t.priv')::uuid, 'cubemeet_created'), 'cde',
  'going public tells everyone, not the creator or the organizer who did it');
select pg_temp.edit(current_setting('t.priv')::uuid, true);
select pg_temp.edit(current_setting('t.priv')::uuid, false);
select is(pg_temp.told(current_setting('t.priv')::uuid, 'cubemeet_created'), 'cde', 'a second time tells nobody');
select pg_temp.be('a');
select pg_temp.edit(current_setting('t.club')::uuid, null, null);
select is(pg_temp.told(current_setting('t.club')::uuid, 'cubemeet_created'), 'bcde',
  'leaving the private community makes it public, so it is announced');
select pg_temp.edit(current_setting('t.pub')::uuid, null);
select is(pg_temp.told(current_setting('t.pub')::uuid, 'cubemeet_created'), 'bcde', 'editing a public one tells nobody again');

select set_config('t.later',
  pg_temp.save(null, true, 'pn Later', false, '88888888-8888-8888-8888-888888888888')::text, true);
update public.communities set membership_type = 'open' where id = '88888888-8888-8888-8888-888888888888';
select is(pg_temp.told(current_setting('t.later')::uuid, 'cubemeet_created'), '',
  'a community that goes public announces nothing');
select pg_temp.edit(current_setting('t.later')::uuid, null, '88888888-8888-8888-8888-888888888888');
select is(pg_temp.told(current_setting('t.later')::uuid, 'cubemeet_created'), '', 'nor does a later edit');

-- 3. Starting.
select pg_temp.be('a');
select public.register_for_cubemeet(current_setting('t.pub')::uuid, '{}'::text[]);
select public.appoint_organizer(current_setting('t.pub')::uuid, pg_temp.id('b'));
select pg_temp.be('b');
select public.register_for_cubemeet(current_setting('t.pub')::uuid, '{}'::text[]);
select pg_temp.be('c');
select public.register_for_cubemeet(current_setting('t.pub')::uuid, '{}'::text[]);
select pg_temp.be('d');
select public.register_for_cubemeet(current_setting('t.pub')::uuid, '{}'::text[]);
select pg_temp.be('b');
select public.start_cubemeet(current_setting('t.pub')::uuid);
select is(pg_temp.told(current_setting('t.pub')::uuid, 'cubemeet_started'), 'acd',
  'the start tells everyone who joined, not whoever started it or a stranger');
select throws_ok($$select public.start_cubemeet(current_setting('t.pub')::uuid)$$, 'P0001', 'invalid_status',
  'it starts once');
select is(pg_temp.told(current_setting('t.pub')::uuid, 'cubemeet_started'), 'acd', 'and tells once');

-- 4. Rights.
select is((select relrowsecurity from pg_class where oid = 'public.push_devices'::regclass), true, 'RLS is on');
select is(has_table_privilege('anon', 'public.push_devices', 'select,insert,update,delete'), false, 'anon has no access to the tokens');
select is(has_table_privilege('authenticated', 'public.push_devices', 'select'), false, 'the app cannot read tokens');
select is(has_table_privilege('authenticated', 'public.push_devices', 'insert'), false, 'nor add one directly');
select is(has_table_privilege('authenticated', 'public.push_devices', 'update'), false, 'nor change one');
select is(has_table_privilege('authenticated', 'public.push_devices', 'delete'), false, 'nor delete one');
select is(has_function_privilege('anon', 'public.save_push_device(text)', 'execute'), false, 'saving needs an account');
select is(has_function_privilege('anon', 'public.remove_push_device(text)', 'execute'), true, 'removing does not');
select is(has_function_privilege('authenticated', 'public.claim_push_messages(uuid[])', 'execute'), false, 'the app cannot claim messages');
select is(has_function_privilege('authenticated', 'public.take_push_tickets()', 'execute'), false, 'nor take tickets');
select is(has_function_privilege('authenticated', 'public.save_push_tickets(text[],text[])', 'execute'), false, 'nor save tickets');
select is(has_function_privilege('authenticated', 'public.forget_push_devices(text[])', 'execute'), false, 'nor forget phones');
select is(has_function_privilege('authenticated', 'public.announce_cubemeet(uuid)', 'execute'), false, 'nor announce');
select is(has_function_privilege('service_role', 'public.claim_push_messages(uuid[])', 'execute'), true, 'the Edge Function can claim');

-- 5. Phones.
set local role authenticated;
select pg_temp.be('c');
select throws_ok($$select * from public.push_devices$$, '42501', null, 'reading the table is refused');
select throws_ok($$select public.save_push_device('hello')$$, '23514', null, 'something else than a token is refused');
select throws_ok($$select public.save_push_device(null)$$, 'P0001', 'invalid_token', 'nothing is refused too');
select public.save_push_device(pg_temp.token('one'));
select public.save_push_device(pg_temp.token('one'));
select pg_temp.be('d');
select public.save_push_device(pg_temp.token('one'));
reset role;
select is((select array_agg(profile_id) from public.push_devices where token = pg_temp.token('one')),
  array[pg_temp.id('d')], 'a phone belongs to the account that used it last');
set local role authenticated;
select pg_temp.be('e');
select public.save_push_device(pg_temp.token('e' || n)) from generate_series(1, 12) n;
reset role;
select is((select count(*) from public.push_devices where profile_id = pg_temp.id('e')), 10::bigint, 'an account keeps 10 phones');
set local role anon;
select public.remove_push_device(pg_temp.token('one'));
reset role;
select is((select count(*) from public.push_devices where token = pg_temp.token('one')), 0::bigint, 'a phone can be removed without an account');

-- 6. What is sent. carol has two phones, dave has none.
delete from public.push_devices;
insert into public.push_devices (token, profile_id) values
  (pg_temp.token('c1'), pg_temp.id('c')), (pg_temp.token('c2'), pg_temp.id('c'));
create function pg_temp.ids(p_meet uuid, p_type text) returns uuid[] language sql as $$
  select array_agg(id) from public.notifications where cubemeet_id = p_meet and type = p_type
$$;
select results_eq(
  $$select token, cubemeet_name, actor_name, event_name from public.claim_push_messages(pg_temp.ids(current_setting('t.pub')::uuid, 'cubemeet_started')) order by token$$,
  $$values (pg_temp.token('c1'), 'pn Edited', 'Bob', null::text), (pg_temp.token('c2'), 'pn Edited', 'Bob', null)$$,
  'a start goes to every phone of the people who joined');
select is((select max(new_count) from public.push_devices), 0::smallint, 'and does not count for the limit');
select results_eq(
  $$select cubemeet_name, actor_name, start_date, place from public.claim_push_messages(pg_temp.ids(current_setting('t.draft')::uuid, 'cubemeet_created')) limit 1$$,
  $$values ('pn Draft', 'Alice', '2027-01-10'::date, 'SM North')$$, 'a new one brings its date and place');
delete from public.push_devices where token = pg_temp.token('c2');
create function pg_temp.claims(p_times integer) returns bigint language plpgsql as $$
declare
  v_all bigint := 0;
  v_now bigint;
begin
  for i in 1..p_times loop
    select count(*) into v_now
    from public.claim_push_messages(pg_temp.ids(current_setting('t.draft')::uuid, 'cubemeet_created'));
    v_all := v_all + v_now;
  end loop;
  return v_all;
end;
$$;
select is(pg_temp.claims(5), 3::bigint, 'at most 4 in 24 hours, with the one before');
select is((select count(*) from public.claim_push_messages(pg_temp.ids(current_setting('t.pub')::uuid, 'cubemeet_started'))), 1::bigint,
  'the limit does not hold back a start');
update public.push_devices set new_since = now() - interval '25 hours';
select is((select count(*) from public.claim_push_messages(pg_temp.ids(current_setting('t.draft')::uuid, 'cubemeet_created'))), 1::bigint,
  'the next day it goes on');
update public.cubemeets set is_private = true where id = current_setting('t.draft')::uuid;
select is((select count(*) from public.claim_push_messages(pg_temp.ids(current_setting('t.draft')::uuid, 'cubemeet_created'))), 0::bigint,
  'one that became private meanwhile is not sent');

-- 7. Tickets.
select public.save_push_tickets(array[pg_temp.token('c1')], array['ticket-1']);
select is((select count(*) from public.take_push_tickets()), 0::bigint, 'a new ticket waits');
update public.push_devices set ticket_at = now() - interval '16 minutes';
select results_eq($$select token, ticket_id from public.take_push_tickets()$$,
  $$values (pg_temp.token('c1'), 'ticket-1')$$, 'later it is handed out');
select is((select count(*) from public.take_push_tickets()), 0::bigint, 'once');

-- 8. Handing over to the Edge Function.
create function pg_temp.queued() returns bigint language sql as $$ select count(*) from net.http_request_queue $$;
delete from vault.secrets where name in ('push_url', 'push_secret');
select set_config('t.before', pg_temp.queued()::text, true);
select pg_temp.be('a');
select pg_temp.save(null, true, 'pn No secret', false);
select is(pg_temp.queued(), current_setting('t.before')::bigint, 'without the secrets nothing is sent');
select vault.create_secret('http://127.0.0.1:9/push', 'push_url');
select vault.create_secret('test-secret', 'push_secret');
select set_config('t.sent', pg_temp.save(null, true, 'pn Sent', false)::text, true);
select is(pg_temp.queued(), current_setting('t.before')::bigint + 1, 'one request for the whole announcement');
select is((select jsonb_array_length(convert_from(body, 'utf8')::jsonb -> 'ids') from net.http_request_queue order by id desc limit 1), 1,
  'with only the rows of people who have a phone');
insert into public.notifications (user_id, category, type, actor_id, cubemeet_id)
values (pg_temp.id('c'), 'cubemeets', 'registration_confirmed', null, current_setting('t.sent')::uuid);
select is(pg_temp.queued(), current_setting('t.before')::bigint + 1, 'other notifications are not sent');
drop extension pg_net cascade;
select lives_ok($$select pg_temp.save(null, true, 'pn Broken', false)$$, 'creating works when sending fails');

-- 9. Deleting the account.
select public.delete_account_data(pg_temp.id('c'));
select is((select count(*) from public.push_devices where profile_id = pg_temp.id('c')), 0::bigint, 'deleting the account removes its phones');

select * from finish();
rollback;
