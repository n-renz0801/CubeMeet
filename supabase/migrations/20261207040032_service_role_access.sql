-- service_role (used only by Edge Functions through the secret key) gets explicit,
-- minimal access like every other role. Local and hosted projects differ in what
-- service_role receives by default, so stop relying on defaults.

alter default privileges for role postgres in schema public
  revoke all on tables from service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from service_role;

revoke all on table public.profiles from service_role;
grant select on table public.profiles to service_role;