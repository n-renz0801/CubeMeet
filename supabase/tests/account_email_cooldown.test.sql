begin;

select plan(17);

-- Table and access ---------------------------------------------------------------------------

select has_table('public', 'account_email_sends', 'account_email_sends exists');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.account_email_sends'::regclass),
  'RLS is enabled on account_email_sends'
);

select ok(
  not has_table_privilege('anon', 'public.account_email_sends', 'select,insert,update,delete'),
  'anon has no privileges on the table'
);

select ok(
  not has_table_privilege('authenticated', 'public.account_email_sends', 'select,insert,update,delete'),
  'authenticated has no privileges on the table'
);

select ok(
  not has_table_privilege('service_role', 'public.account_email_sends', 'select,insert,update,delete'),
  'service_role has no direct privileges on the table (only through the function)'
);

-- Who may run the function ---------------------------------------------------------------------

select ok(
  not has_function_privilege('anon', 'public.claim_account_email(text, text)', 'execute'),
  'anon cannot run claim_account_email'
);

select ok(
  not has_function_privilege('authenticated', 'public.claim_account_email(text, text)', 'execute'),
  'authenticated cannot run claim_account_email'
);

select ok(
  has_function_privilege('service_role', 'public.claim_account_email(text, text)', 'execute'),
  'service_role can run claim_account_email'
);

-- Behaviour ----------------------------------------------------------------------------------

select is(
  public.claim_account_email(repeat('a', 64), 'signup_existing'),
  true,
  'the first claim for an address and kind succeeds'
);

select is(
  public.claim_account_email(repeat('a', 64), 'signup_existing'),
  false,
  'a second claim within the hour is refused'
);

select is(
  public.claim_account_email(repeat('a', 64), 'forgot_username'),
  true,
  'another kind for the same address is separate'
);

select is(
  public.claim_account_email(repeat('b', 64), 'signup_existing'),
  true,
  'another address is separate'
);

update public.account_email_sends
set sent_at = now() - interval '61 minutes'
where email_hash = repeat('a', 64) and kind = 'signup_existing';

select is(
  public.claim_account_email(repeat('a', 64), 'signup_existing'),
  true,
  'a claim after the hour has passed succeeds again'
);

select is(
  public.claim_account_email(repeat('a', 64), 'signup_existing'),
  false,
  'and starts a new cooldown'
);

-- Bad input ----------------------------------------------------------------------------------

select throws_ok(
  $$select public.claim_account_email('not-a-hash', 'signup_existing')$$,
  '23514',
  null,
  'a malformed hash is rejected'
);

select throws_ok(
  $$select public.claim_account_email(repeat('c', 64), 'something_else')$$,
  '23514',
  null,
  'an unknown kind is rejected'
);

select is(
  (select count(*)::int from public.account_email_sends),
  3,
  'rejected claims leave no rows behind'
);

select * from finish();

rollback;
