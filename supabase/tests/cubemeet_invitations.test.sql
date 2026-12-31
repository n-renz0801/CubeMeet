begin;

select plan(73);

-- Olga organizes, Ned organizes with her. Ina, Jay and Kim are invited, Pia takes part, Sam is a
-- stranger, Dee has deleted their account.
insert into public.profiles (id, username, display_name, terms_accepted_version) values
  ('00000000-0000-0000-0000-00000000000a', 'ci_olga', 'Olga', 'test'),
  ('00000000-0000-0000-0000-00000000000b', 'ci_ned', 'Ned', 'test'),
  ('00000000-0000-0000-0000-00000000000c', 'ci_ina', 'Ina', 'test'),
  ('00000000-0000-0000-0000-00000000000d', 'ci_jay', 'Jay', 'test'),
  ('00000000-0000-0000-0000-00000000000e', 'ci_kim', 'Kim', 'test'),
  ('00000000-0000-0000-0000-00000000000f', 'ci_pia', 'Pia', 'test'),
  ('00000000-0000-0000-0000-000000000001', 'ci_sam', 'Sam', 'test');
insert into public.profiles (id, username, display_name, terms_accepted_version, deleted_at) values
  ('00000000-0000-0000-0000-000000000002', null, 'Deleted User', 'test', now());

create function pg_temp.p(n text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000000' || case n when 'olga' then 'a' when 'ned' then 'b'
    when 'ina' then 'c' when 'jay' then 'd' when 'kim' then 'e' when 'pia' then 'f'
    when 'sam' then '1' when 'dee' then '2' end)::uuid
$$;
create function pg_temp.act(n text) returns text language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.p(n), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.id(n text) returns uuid language sql stable as $$
  select current_setting('t.' || n)::uuid
$$;
create function pg_temp.meet(p_name text, p_private boolean) returns text language sql as $$
  select public.save_cubemeet_plan(null, true, 1::smallint, p_name, null, 'physical', 'Hall', null,
    null, null, null, '2099-03-10', '10:00', null, null, 'UTC', null,
    '[{"code":"333","formats":["bo1"]},{"code":"222","formats":["bo1"]}]'::jsonb, 'competitive',
    p_private)::text
$$;
-- How the newest invitation stands, read past the policies.
create function pg_temp.stands(m text, n text, e text default null) returns text
language sql security definer as $$
  select string_agg(status, ',' order by status) from public.cubemeet_invitations
  where cubemeet_id = pg_temp.id(m) and invitee_id = pg_temp.p(n) and event_code is not distinct from e
$$;
-- The bell of a person: the open and read rows of invitations.
create function pg_temp.bell(m text, n text) returns text language sql security definer as $$
  select coalesce(string_agg(coalesce(event_code, 'meet') || case when read_at is null then '' else ' read' end,
    ', ' order by event_code nulls first), '')
  from public.notifications
  where cubemeet_id = pg_temp.id(m) and user_id = pg_temp.p(n) and type = 'cubemeet_invitation_received'
$$;
create function pg_temp.is_in(m text, n text) returns text language sql security definer as $$
  select concat_ws(' ',
    case when exists (select 1 from public.cubemeet_participants
      where cubemeet_id = pg_temp.id(m) and profile_id = pg_temp.p(n)) then 'meet' end,
    (select string_agg(event_code, ' ' order by event_code) from public.cubemeet_event_registrations
      where cubemeet_id = pg_temp.id(m) and profile_id = pg_temp.p(n)),
    (select 'round:' || string_agg(event_code, ' ' order by event_code) from public.cubemeet_round_entries
      where cubemeet_id = pg_temp.id(m) and profile_id = pg_temp.p(n)))
$$;
create function pg_temp.capacity(m text, c integer) returns void language sql security definer as $$
  update public.cubemeets set registration_capacity = c where id = pg_temp.id(m)
$$;
create function pg_temp.closed(m text, c text) returns void language sql security definer as $$
  update public.cubemeets set registration_override = c where id = pg_temp.id(m)
$$;
grant execute on all functions in schema pg_temp to authenticated, anon;

select pg_temp.act('olga');
set local role authenticated;
select set_config('t.m', pg_temp.meet('ci Meet', false), true);
select set_config('t.x', pg_temp.meet('ci Private', true), true);
select public.appoint_organizer(pg_temp.id('m'), pg_temp.p('ned'));
select pg_temp.act('pia');
select public.register_for_cubemeet(pg_temp.id('m'), '{333}');

-- 1. Who may invite whom.
select pg_temp.act('sam');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'))$$, 'P0001',
  'cubemeet_not_found', 'a stranger cannot invite');
select pg_temp.act('pia');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'))$$, 'P0001',
  'cubemeet_not_found', 'someone who takes part cannot invite');
select pg_temp.act('olga');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'))$$,
  'the creator invites');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'))$$, 'P0001',
  'already_invited', 'once at a time');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'), '333')$$,
  'to an event is another invitation');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'), '333')$$, 'P0001',
  'already_invited', 'also once at a time');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('olga'))$$, 'P0001',
  'cannot_invite_self', 'not yourself');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('dee'))$$, 'P0001',
  'user_not_found', 'not a deleted account');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('pia'))$$, 'P0001',
  'already_registered', 'not someone who is in');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('pia'), '333')$$, 'P0001',
  'already_registered', 'not to an event they are in');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('jay'), '444')$$, 'P0001',
  'invalid_events', 'not to an event that is not there');
select pg_temp.act('ned');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('jay'))$$,
  'another organizer invites');
select is(pg_temp.bell('m', 'ina'), 'meet, 333', 'the bell of the invited person has both');

-- 2. Who can read them.
select pg_temp.act('ina');
select is((select count(*) from public.cubemeet_invitations), 2::bigint, 'the invited person reads their own');
select pg_temp.act('ned');
select is((select count(*) from public.cubemeet_invitations where cubemeet_id = pg_temp.id('m')),
  3::bigint, 'every organizer reads all');
select pg_temp.act('pia');
select is((select count(*) from public.cubemeet_invitations), 0::bigint, 'who takes part reads none');
select throws_ok($$insert into public.cubemeet_invitations (cubemeet_id, inviter_id, invitee_id)
  values (pg_temp.id('m'), pg_temp.p('pia'), pg_temp.p('sam'))$$, '42501', null, 'nobody writes the table');
select throws_ok($$update public.cubemeet_invitations set status = 'accepted'$$, '42501', null,
  'nobody changes the table');
select throws_ok($$delete from public.cubemeet_invitations$$, '42501', null, 'nobody deletes from it');
set local role anon;
select throws_ok($$select 1 from public.cubemeet_invitations$$, '42501', null, 'a visitor reads none');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'))$$, '42501', null,
  'a visitor cannot invite');
select throws_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true)$$, '42501', null,
  'a visitor cannot answer');
select throws_ok($$select public.withdraw_cubemeet_invitation(pg_temp.id('m'), pg_temp.p('ina'))$$,
  '42501', null, 'a visitor cannot take one back');
set local role authenticated;

-- 3. Yes to an event: the Cubemeet, the event and Round 1 at once, also when registration is closed.
select pg_temp.closed('m', 'closed');
select pg_temp.act('sam');
select throws_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true)$$, 'P0001',
  'no_pending_invitation', 'who is not invited cannot answer');
select throws_ok($$select public.register_for_cubemeet(pg_temp.id('m'))$$, 'P0001',
  'registration_closed', 'and it is closed to them');
select pg_temp.act('ina');
select lives_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true, '333')$$,
  'yes to the event');
select is(pg_temp.is_in('m', 'ina'), 'meet 333 round:333', 'in the Cubemeet, the event and Round 1');
select is(pg_temp.stands('m', 'ina', '333'), 'accepted', 'that invitation is answered');
select is(pg_temp.stands('m', 'ina'), 'accepted', 'and so is the one to the Cubemeet');
select is(pg_temp.bell('m', 'ina'), 'meet read, 333 read', 'both are read');
select throws_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), false, '333')$$, 'P0001',
  'no_pending_invitation', 'an answer cannot be changed');

-- 4. Yes to the Cubemeet, with the events picked.
select pg_temp.act('jay');
select throws_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true, null, '{444}')$$,
  'P0001', 'invalid_events', 'an odd event is refused');
select is(pg_temp.stands('m', 'jay'), 'pending', 'and the invitation stays open');
select lives_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true, null, '{222}')$$,
  'yes with an event');
select is(pg_temp.is_in('m', 'jay'), 'meet 222 round:222', 'in for that event');
select is((select count(*) from public.notifications where user_id = pg_temp.p('jay')
  and type = 'registration_confirmed'), 0::bigint, 'the bell does not say it twice');

-- 5. Someone in the Cubemeet, invited to another event.
select pg_temp.act('olga');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('pia'), '222')$$,
  'someone who is in can be invited to an event');
select pg_temp.act('pia');
select lives_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true, '222')$$, 'yes');
select is(pg_temp.is_in('m', 'pia'), 'meet 222 333 round:222 333', 'the other event stays');

-- 6. No, and again.
select pg_temp.act('olga');
select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('kim'));
select pg_temp.act('kim');
select lives_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), false)$$, 'no');
select is(pg_temp.stands('m', 'kim'), 'declined', 'it is declined');
select is(pg_temp.is_in('m', 'kim'), '', 'and they are not in');
select throws_ok($$select public.register_for_cubemeet(pg_temp.id('m'))$$, 'P0001',
  'registration_closed', 'after a no it is closed again');
select pg_temp.act('olga');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('kim'))$$,
  'they can be invited again');

-- 7. Taking it back.
select pg_temp.act('pia');
select throws_ok($$select public.withdraw_cubemeet_invitation(pg_temp.id('m'), pg_temp.p('kim'))$$, 'P0001',
  'cubemeet_not_found', 'only organizers take one back');
select pg_temp.act('ned');
select lives_ok($$select public.withdraw_cubemeet_invitation(pg_temp.id('m'), pg_temp.p('kim'))$$,
  'any organizer can');
select is(pg_temp.stands('m', 'kim'), 'declined,withdrawn', 'it is withdrawn');
select throws_ok($$select public.withdraw_cubemeet_invitation(pg_temp.id('m'), pg_temp.p('kim'))$$, 'P0001',
  'no_pending_invitation', 'only once');

-- 8. The limit of places.
select pg_temp.act('olga');
select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('kim'));
select pg_temp.capacity('m', 3);
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'))$$, 'P0001',
  'registration_full', 'nobody new can be invited to a full one');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'), '222')$$, 'P0001',
  'registration_full', 'nor to its event');
select lives_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('ina'), '222')$$,
  'someone who is in can');
select pg_temp.act('kim');
select throws_ok($$select public.respond_to_cubemeet_invitation(pg_temp.id('m'), true)$$, 'P0001',
  'registration_full', 'yes does not get past the limit, also when registration is closed');
select is(pg_temp.stands('m', 'kim'), 'declined,pending,withdrawn', 'the invitation stays open');
select pg_temp.capacity('m', null);

-- 9. Joining the usual way is an answer, also when it is closed.
select lives_ok($$select public.register_for_cubemeet(pg_temp.id('m'), '{333}')$$,
  'who is invited joins the usual way');
select is(pg_temp.stands('m', 'kim'), 'accepted,declined,withdrawn', 'that answers the invitation');
select pg_temp.closed('m', null);
select pg_temp.act('ina');
select public.set_my_events(pg_temp.id('m'), '{222,333}');
select is(pg_temp.stands('m', 'ina', '222'), 'accepted', 'picking the event answers too');

-- 10. The end of an event, and of the Cubemeet.
select pg_temp.act('olga');
select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'));
select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'), '222');
select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'), '333');
reset role;
update public.cubemeet_events set ended_at = now() where cubemeet_id = pg_temp.id('m') and event_code = '222';
set local role authenticated;
select is(pg_temp.stands('m', 'sam', '222'), 'withdrawn', 'an ended event closes its invitations');
select is(pg_temp.bell('m', 'sam'), 'meet, 333', 'it leaves the bell, the others stay');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('kim'), '222')$$, 'P0001',
  'event_ended', 'nobody is invited to an ended event');
select lives_ok($$select public.remove_cubemeet_event(pg_temp.id('m'), '333')$$, 'an event is removed');
select is(pg_temp.bell('m', 'sam'), 'meet', 'its invitations go with it');
reset role;
update public.cubemeets set status = 'concluded' where id = pg_temp.id('m');
set local role authenticated;
select is(pg_temp.stands('m', 'sam'), 'withdrawn', 'a finished Cubemeet closes the rest');
select is(pg_temp.bell('m', 'sam'), '', 'and the bell is empty');
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('m'), pg_temp.p('sam'))$$, 'P0001',
  'invalid_status', 'nobody is invited to a finished one');

-- 11. A private one.
select pg_temp.act('sam');
select is((select count(*) from public.cubemeets where id = pg_temp.id('x')), 0::bigint,
  'a stranger cannot see it');
select pg_temp.act('olga');
select public.invite_to_cubemeet(pg_temp.id('x'), pg_temp.p('sam'));
select pg_temp.act('sam');
select is((select name from public.cubemeets where id = pg_temp.id('x')), 'ci Private',
  'an open invitation opens it');
select public.respond_to_cubemeet_invitation(pg_temp.id('x'), false);
select is((select count(*) from public.cubemeets where id = pg_temp.id('x')), 0::bigint,
  'after a no it is closed again');

-- 12. The phone: quiet ones share the 4 a day, also from a private Cubemeet.
select pg_temp.act('olga');
select public.invite_to_cubemeet(pg_temp.id('x'), pg_temp.p('sam'), '333');
reset role;
insert into public.push_devices (token, profile_id) values ('ExponentPushToken[ci]', pg_temp.p('sam'));
select is((select type || ' ' || event_name || ' ' || actor_name from public.claim_push_messages(
  array(select id from public.notifications where user_id = pg_temp.p('sam')
    and cubemeet_id = pg_temp.id('x') and event_code = '333'))),
  'cubemeet_invitation_received 3x3 Olga', 'the phone hears of it');
select is((select new_count from public.push_devices where profile_id = pg_temp.p('sam')), 1::smallint,
  'it counts');
update public.push_devices set new_count = 4 where profile_id = pg_temp.p('sam');
select is_empty($$select * from public.claim_push_messages(
  array(select id from public.notifications where user_id = pg_temp.p('sam')
    and type = 'cubemeet_invitation_received'))$$, 'not more than 4 a day');

-- 13. The most open ones, and deleting an account.
insert into public.profiles (id, username, display_name, terms_accepted_version)
select ('10000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, 'ci_n' || n, 'N', 'test'
from generate_series(1, 99) n;
insert into public.cubemeet_invitations (cubemeet_id, inviter_id, invitee_id)
select pg_temp.id('x'), pg_temp.p('olga'), ('10000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid
from generate_series(1, 99) n;
set local role authenticated;
select throws_ok($$select public.invite_to_cubemeet(pg_temp.id('x'), pg_temp.p('kim'))$$, 'P0001',
  'too_many_pending', 'at most 100 open ones');
reset role;
select public.delete_account_data(pg_temp.p('sam'));
select is(pg_temp.stands('x', 'sam', '333'), 'withdrawn', 'deleting an account closes them');
select is(pg_temp.bell('x', 'sam'), '', 'and the bell is empty');

select * from finish();
rollback;
