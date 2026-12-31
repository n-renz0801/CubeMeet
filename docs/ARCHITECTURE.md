# Architecture

## Overview
One Expo app (Android, iOS and web; iOS is untested so far) talks directly to Supabase. There is no custom API server or background worker.

## Client
- Expo SDK 57, Expo Router (routes in `src/app/`), TypeScript strict. The final design changes some routes: see "Navigation" in `docs/SCREENS.md`
- NativeWind 4.2.6 / Tailwind 3.4.17, `global.css` imported in `src/app/_layout.tsx`
- Supabase client in `src/lib/supabase.ts` (session storage in `src/lib/auth-storage.native.ts` (AES-256 encrypted session in AsyncStorage, key in SecureStore) on Android and iOS and browser localStorage on web via `src/lib/auth-storage.ts`; auto-refresh only while app is active)

## Backend (Supabase)
- Postgres for all data; migrations in `supabase/migrations/` via Supabase CLI v3 (`--remote` for the hosted project)
- Auth for accounts and sessions; Storage for images; Realtime only for live rankings and round status, and notifications
- RLS on every table; role checks via `security definer` helper functions (creator, organizer, participant, community owner/member)
- RPC functions for atomic operations: registration with capacity check, withdrawal/removal cascades, ownership transfer, round advancement, solve entry and recalculation, scramble assignment, conclusion
- WCA format calculations (Bo1/2/3, Mo3, Ao5, DNF/DNS, ties, competition ranking) implemented in SQL; results always derived from solves
- Deadline and capacity closing are computed at read time (no scheduled job needed)
- Edge Functions only for: login by username or email (`login`), email (`account-email`), account deletion (`delete-account`)

## Scrambles
- `scrambles` table with a unique constraint on the normalised scramble string, platform-wide and permanent
- Used scrambles are never deleted or returned to the reserve pool
- Read only through functions: nobody sees one before its round starts, organizers included; then anyone in the Cubemeet sees a person's solved scrambles and their next one. Spares only organizers
- Source: cubing.js on the phone (own copy in `src/features/cubemeets/cubing`), or tapped or pasted in. No server part

## Database changes for the final design
Fourteen items, D1 to D14, are listed at the end of `docs/SCREENS.md` with the functions they touch. All are built, on local and hosted. Ask the owner before each migration. The three with the most risk:
- Status changes that happen by themselves (D1, D2) run in the same transaction as the solve that causes them, through triggers that lock the round, so two last times saved at once finish it only once. Keep it that way.
- "Start the next round" and "Undo" (D3, D4) lock the Cubemeet and then read the status and the times again, because another organizer may have been faster. Saving a time takes the same lock in share mode, so a time and an undo cannot cross.
- Reading without an account (D9) goes through `list_public_cubemeets` and `get_public_cubemeet` (only `anon` may run them), which return only the allowed fields. The tables stay closed to `anon`.

## Folder structure
```
src/app/            routes only
src/features/       auth, communities, cubemeets, feedback, friends, legal, notifications, records
src/components/ui/  shared UI
src/lib/            supabase client, session storage
src/theme/          palette and colors
src/types/          generated database types
supabase/           migrations, functions, tests
docs/
```

## Private Cubemeets and communities
`cubemeets.is_private` or a community with `membership_type` `private` hides a row in the read policies and lists. `link_access` holds who opened a link, `share_links` the codes; the app reads neither directly. `get_private_cubemeet` and `get_private_community` give a signed-in stranger only the name, date and owner. Codes come from `get_share_link` and `renew_share_link`; `open_share_link` writes `link_access` for the signed-in person. `preview_share_link` and `get_public_community` are for visitors without an account and never say who is in it.

## Phone notifications (D19)
A new row in `notifications` of three types starts the trigger `notifications_push`. It calls the Edge Function `push` through `pg_net`, with the address and a secret from Vault (`push_url`, `push_secret`; the function has the same secret as `PUSH_SECRET`). Without those two nothing is sent, and a failure never stops creating, starting or ending. The function claims the messages (`claim_push_messages`, where the 4 a day are counted), sends them to Expo, and forgets phones that are gone. `push_devices` is closed to the app: it only calls `save_push_device` and `remove_push_device`. The token is enough to remove a phone, so one that logged out offline can still do it at its next start.

## Known risks
- `security definer` functions bypass RLS: every one needs explicit permission checks and SQL tests
- Hidden-scramble protection must be enforced in the database
- Free-tier limits (pausing after inactivity, no automatic backups, limited auth emails)
- Account deletion must keep historical results as "Deleted User"
- Username-or-email login needs an enumeration-safe lookup

## Database security pattern (every table in public)
The migration `baseline_security` revokes the automatic anon and authenticated privileges on new tables and sequences that the postgres role creates in public. A new table starts with no app access at all. For each new table, in the SAME migration file:

1. Enable RLS: `alter table public.<name> enable row level security;`
2. Grant back only what each role needs, for example `grant select on table public.<name> to anon, authenticated;`
3. Write one policy per operation, each aimed at a role (`to anon` or `to authenticated`), never a catch-all.
4. Reads use `using (...)`. Inserts use `with check (...)`. Updates use both, so a user cannot reassign a row to someone else.
5. Wrap the current user lookup as `(select auth.uid())` inside policies.
6. Atomic or privileged operations go through `security definer` functions with a fixed `search_path`. In the same migration, run `revoke execute on function <name> from public, anon;` and grant execute only to the roles that need it (a schema-level default cannot remove the built-in public execute permission on functions).
7. Add a pgTAP test in `supabase/tests/` that checks allowed and denied operations for select, insert, update and delete, as anon and as authenticated. Run it with `npx supabase test db`.
8. Views bypass RLS by default: every view needs deliberate handling before it is exposed.

The guard test `supabase/tests/baseline_security.test.sql` fails if any table in public has RLS disabled, and checks that new tables give anon and authenticated no privileges by default. A table created by an extension would need an explicit decision.

## Local database workflow (Supabase CLI v3 is local by default)
- Docker Desktop must be running. Start the local stack with `npx supabase start` and stop it with `npx supabase stop` (stop it when you are not working on the database: local services listen on the network and Studio has no login).
- New migration: `npx supabase migration new <name>`, then write the SQL in the file it creates. Never edit an applied migration; add a new one.
- Apply to the LOCAL database: `npx supabase migration up`. Run tests: `npx supabase test db`.
- Anything that touches the hosted project needs `--remote` and is a deliberate, separate step (for example `npx supabase db push --remote`).
- Regenerate types after any schema change (writes UTF-8; plain `>` in older PowerShell writes UTF-16):

    $types = npx supabase gen types --lang typescript | Out-String
    [IO.File]::WriteAllText("$PWD\src\types\database.types.ts", $types)

  The generated file `src/types/database.types.ts` is listed in `.prettierignore` and is passed to `createClient<Database>` in `src/lib/supabase.ts`.
- Known issue: `supabase link` writes the hosted project's service versions into `supabase/.temp/`. If `npx supabase start` fails with "failed to pull docker image ... postgrest:v17.1 ... not found", move `supabase/.temp/rest-version` out of that folder and run start again (done on 3 Dec 2026; a backup is in the Windows temp folder as `rest-version.bak`). Re-running `supabase link` may bring the file back. The local stack then runs a slightly different PostgREST version than the hosted project.
- Storage: direct SQL deletes on `storage.objects` are blocked by the trigger `storage.protect_delete()` unless the session setting `storage.allow_delete_query` is `true` (the Storage API sets it). Delete files through the Storage API; in a pgTAP test use `set local storage.allow_delete_query = 'true';` before the delete. Bucket size and MIME limits are enforced by the Storage API, so test them with a real upload against the hosted project.
- The `supabase_vector` container may keep restarting on Windows (local analytics needs Docker exposed on tcp://localhost:2375). It is harmless for our work.
