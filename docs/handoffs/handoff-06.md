# CubeMeet handoff 06 (7 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made after handoff 05" and "Open items added after handoff 05", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern, local database workflow, how to regenerate types), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md`: its sections "How Renz wants to work" and "Environment notes and known issues" still apply unchanged

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 459498e. The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- The local Supabase stack may still be running. Stop it with `npx supabase stop` when not testing migrations.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress.

### Done since handoff 05
- Real log-in verified on Android with a hosted test account (username testcuber0801; only Renz knows the password): log-in by username and by email works, the screen returns to the tabs, and the session survives fully closing and reopening the app. The signed-in Profile tab still shows a placeholder ("Your profile and settings will appear here").
- Help screen (commit cae4f04): two bordered rows, "Reset your password" and "Find your username". `src/app/(auth)/forgot-password.tsx` and `forgot-username.tsx` are TEMPORARY stubs.
- Sign-up failure checks on hosted: a taken username, an invalid username and a missing display name all return HTTP 500 with no usable body; an existing email returns 422 `user_already_exists`; a missing `terms_version` returns the trigger message. Auth gives no field-level reason.
- Migration `20261207052334_username_available.sql` and test `username_available.test.sql`: function `public.username_available(candidate text)`, security definer, execute for anon and authenticated only. Applied to the LOCAL stack; 4 test files and 40 tests pass.
- The profiles migration was read in full: no foreign key to the auth users table on purpose, `terms_version` is only checked for not empty and 1 to 40 characters.

### Awaiting verification
- `username_available` is NOT on hosted yet, and `src/types/database.types.ts` has NOT been regenerated since it was added.
- iOS untested. Web works, but the four tabs appear at the top (open item 10). The unread badge on the bell has not been seen on screen. The hosted password rules were set by hand in the dashboard.
- Sign-up with an existing email: behavior must be re-checked once email confirmation is on (open item 14).

## Next steps, in order
1. Regenerate the types locally (command in `docs/ARCHITECTURE.md`), run `npx tsc --noEmit`, commit. Push the migration to hosted: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` first, then the real push after Renz agrees, then `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`. Check on hosted with a temp-folder script that calls `POST {url}/rest/v1/rpc/username_available` with only the `apikey` header (the publishable key from `.env`) and body `{"candidate":"..."}`: expect true for a free name and false for `testcuber0801`.
2. Sign-up screen, a UI step: read the design skills, show a mockup in chat first, and replace the `/sign-up` stub. Fields: username, display name, email, password (show or hide eye), required Terms and Privacy checkbox. Device checks use the same rules as the database. Call `username_available` before submitting. Pass `username`, `display_name` and `terms_version` (the constant `draft-1`) as sign-up metadata. Map errors: 422 `user_already_exists` to an email message, 422 `weak_password`, 429, and a generic message for anything else, including a lost username race. Decide with Renz whether the Terms and Privacy links point to stub screens until the legal screens exist.
3. Verify-email screen, forgot-password and forgot-username (Edge Function, same message whether or not the email exists), legal screens (plain-language drafts marked as drafts, reviewed by Renz before public release), Terms and Privacy links on the signed-out Profile tab, then the free-tier SMTP provider and email confirmation on (hosted) before sharing the app.
4. Profile and settings screens: the signed-in Profile tab, edit display name (1 to 40 characters) and bio (300), sign out with the current-session scope passed explicitly, sign out other sessions, and the account deletion design (design only; soft delete as recorded).
5. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved (do not re-ask)
- Everything listed under "Decisions approved" in `docs/handoffs/handoff-05.md`, plus the sign-up approach in "Decisions made after handoff 05": device checks mirror the database rules, `username_available` is asked before submitting, and the app sends `draft-1` as the terms version until the legal texts are reviewed.
- The test account stays for testing the signed-in screens and is deleted (auth user and its profile row) before the app is shared.

## Open decisions and questions
- Open item 13: the real `terms_version` rule before the public release. Open item 14: sign-up behavior for an existing email once confirmation is on.
- The account deletion function (privileged, soft delete) is designed in Phase 2 step 4 and built later; open item 6, the ownership part, needs Phase 3.
- Not in the PRD, ask when relevant: resend the confirmation email, and the email confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.