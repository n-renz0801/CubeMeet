begin;

select plan(8);

-- Test data: three accounts. The sign-up trigger creates their profiles from the metadata. ------

insert into auth.users (id, aud, role, email, email_confirmed_at, raw_user_meta_data)
values
  (
    '00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated',
    'acct.one@example.com', now(),
    '{"username": "acct_one", "display_name": "One", "terms_version": "2026-12-07-draft"}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated',
    'acct.two@example.com', null,
    '{"username": "acct_two", "display_name": "Two", "terms_version": "2026-12-07-draft"}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-0000000000a3', 'authenticated', 'authenticated',
    'acct.three@example.com', now(),
    '{"username": "acct_three", "display_name": "Three", "terms_version": "2026-12-07-draft"}'::jsonb
  );

-- Mark the third account as deleted (soft delete: username cleared, deleted_at set).
update public.profiles
set deleted_at = now(), username = null
where id = '00000000-0000-4000-8000-0000000000a3';

-- Who may run the function ---------------------------------------------------------------------

select ok(
  not has_function_privilege('anon', 'public.account_for_email(text)', 'execute'),
  'anon cannot run account_for_email'
);

select ok(
  not has_function_privilege('authenticated', 'public.account_for_email(text)', 'execute'),
  'authenticated cannot run account_for_email'
);

select ok(
  has_function_privilege('service_role', 'public.account_for_email(text)', 'execute'),
  'service_role can run account_for_email'
);

-- Behaviour ----------------------------------------------------------------------------------

select is(
  public.account_for_email('Acct.One@Example.com'),
  'acct_one',
  'a confirmed account is found, ignoring letter case and spaces'
);

select is(
  public.account_for_email('  acct.one@example.com '),
  'acct_one',
  'surrounding spaces are ignored'
);

select is(
  public.account_for_email('nobody@example.com'),
  null,
  'an unknown email returns null'
);

select is(
  public.account_for_email('acct.two@example.com'),
  null,
  'an unconfirmed account returns null'
);

select is(
  public.account_for_email('acct.three@example.com'),
  null,
  'a deleted account returns null'
);

select * from finish();

rollback;
