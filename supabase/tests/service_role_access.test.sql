begin;
select plan(3);

select ok(
  has_table_privilege('service_role', 'public.profiles', 'select'),
  'service_role can read profiles (needed by the login function)'
);

select ok(
  not has_table_privilege('service_role', 'public.profiles', 'insert,update,delete,truncate'),
  'service_role cannot write to profiles directly'
);

create table public.guard_probe_service (id int);

select ok(
  not has_table_privilege('service_role', 'public.guard_probe_service', 'select,insert,update,delete,truncate'),
  'new tables in public give service_role no privileges by default'
);

select * from finish();
rollback;