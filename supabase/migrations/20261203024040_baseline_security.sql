-- Baseline security: new tables and sequences in public are not exposed to the app by default.
-- Every table must get explicit grants and RLS policies in its own migration.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;