begin;
select plan(3);

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'every table in public has row level security enabled'
);

create table public.guard_probe (id int);

select ok(
  not has_table_privilege('anon', 'public.guard_probe', 'select,insert,update,delete,truncate,references,trigger'),
  'new tables in public give anon no privileges by default'
);

select ok(
  not has_table_privilege('authenticated', 'public.guard_probe', 'select,insert,update,delete,truncate,references,trigger'),
  'new tables in public give authenticated no privileges by default'
);

select * from finish();
rollback;