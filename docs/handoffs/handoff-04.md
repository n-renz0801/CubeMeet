# CubeMeet handoff 04 (7 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last section, "Notes from 7 Dec 2026", holds the newest findings and may need folding into the right place)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern and local database workflow), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 2ebfe19. The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress. Hosted setup (old step 1) is DONE.

### Done in Phase 2
- `profiles` migration (`supabase/migrations/20261205014306_profiles.sql`): table, sign-up trigger, RLS, column-level update grants, pgTAP test. Follow-up migration `20261207040032_service_role_access.sql` (explicit read access to profiles for service_role) with its own test. All three migrations (baseline, profiles, service role access) are applied to the LOCAL and the HOSTED database.
- Local auth settings in `supabase/config.jsonc` (CLI v3 uses `config.jsonc`): password minimum 8 with `lower_upper_letters_digits`, email confirmations on.
- Login Edge Function `supabase/functions/login` (`verify_jwt` false, `withSupabase` with `auth: "publishable"`), deployed to hosted. Request body `{ identifier, password }`. Success returns 200 `{ session: { access_token, refresh_token, expires_in, expires_at, token_type } }`. Failures: 401 `invalid_credentials` (one identical generic body for unknown username, unknown email and wrong password), 403 `email_not_confirmed` (only with the correct password), 429 `rate_limited`, 400 `bad_request`, 405, 500 `server_error`, 502 for an unexpected auth response.
- Hosted Auth (7 Dec 2026): password rules set by hand in the dashboard (minimum 8, lower, upper and digit; weak passwords are rejected with `weak_password`), IP address forwarding on, email confirmation OFF until the SMTP provider is set up.
- Hosted login checks passed (7 Dec 2026): identical generic 401 body in all failure cases, median failure time for real and unknown accounts within about 45 ms (10 alternated rounds after warm-up; the first calls after idle are slow, about 1.4 s), success by username and by email returns a session. The check scripts were run from the temp folder and are NOT in the repo. The test account and its profile row were deleted, so hosted holds no test data.
- App side: auth session provider (`src/features/auth/auth-provider.tsx`, wraps the app in `src/app/_layout.tsx`), signed-out Profile tab (`src/features/auth/signed-out-profile.tsx`), shared `Button` and `BackHeader` (`src/components/ui`), route group `src/app/(auth)` with TEMPORARY stub screens `login.tsx` and `sign-up.tsx`. `tsconfig.json` excludes `supabase/functions` from the app type check.

### Awaiting verification
- Renz has NOT yet run the two read-only commands in next step 1 below, so `src/lib/supabase.ts` and the storage-related packages have not been seen in this chat.
- Not explicitly confirmed since handoff 03: that the Log in and Create account buttons open their stub screens with a working back arrow, and that the other tabs and the bell look unchanged.
- iOS untested. Web works, but the four tabs appear at the top (open item 10).
- The hosted password rules were set by hand in the dashboard and confirmed only by behavior (the weak passwords were rejected), not by reading the settings back.

## Next steps, in order
1. Secure session storage (open item 12). First ask Renz to run these two commands in PowerShell in the repo folder and paste the output (check that no key is hard-coded in `supabase.ts` before pasting):
   `Get-Content src\lib\supabase.ts`
   `Select-String -Path package.json -Pattern 'async-storage|secure-store|expo-sqlite|crypto|supabase|"expo"' | ForEach-Object { $_.Line.Trim() }`
   Then check the current Supabase and Expo docs for the recommended secure storage pattern for supabase-js in Expo (including size limits of the secure store and how web is handled), bring Renz a recommendation with reasons, and wait for approval before writing code.
2. Build the real log-in screen replacing the stub. Design approved: Option A (labels above bordered fields, inline filled blue Log in button, outlined Create account button under a divider) with Placement 1: a single "Need help logging in?" link under the password field. Generic error message at the top of the form (alert icon, ink border, plain text, no red). Loading state on the button. Call the Edge Function with `supabase.functions.invoke("login", { body: { identifier, password } })`, then `supabase.auth.setSession` with the returned tokens. Handle 401, 403, 429 and server errors. Check the current supabase-js docs for how `invoke` reports non-2xx responses before writing the code.
3. Help screen (route `/help`): two bordered rows, "Reset your password" ("We'll email you a link.") and "Find your username" ("We'll email it to you."), already approved visually.
4. Sign-up screen (username, display name, email, password rules, required Terms and Privacy checkbox; pass `username`, `display_name` and `terms_version` as sign-up metadata, because the database trigger requires them), verify-email screen, forgot-password, forgot-username (Edge Function, same message whether or not the email exists), legal screens (`src/app/legal/terms` and `privacy`, plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab. Set up the free-tier SMTP provider and turn email confirmation on (hosted) before sharing the app.
5. Profile and settings screens: edit display name (1 to 40 characters) and bio (300 characters), sign out (current session scope passed explicitly, because the default signs out every device), sign out other sessions, and the account deletion design recorded in the docs (design only; see the soft delete finding in the open items below).
6. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved in the Phase 2 conversation (do not re-ask)
- Rate limiting Option A: Supabase built-in per-IP limits with the real user IP forwarded by the function. No custom attempts table for now.
- Free-tier SMTP provider for real auth emails; built-in sender only for local development.
- Profile picture last. A deleted account's username is freed. Terms and Privacy: required checkbox, version and time stored on the profile. Email change is out of Phase 2. Security notifications are email-only. Forgot-username: same message either way, username emailed only if the account exists. Bio limit 300 characters.
- Navigation: visitors can browse logged out; auth screens open on top of the tabs; the Profile tab shows Log in and Create account when signed out.
- Signed-out Profile tab wording: "Log in to see your profile" and "Create an account to build your cubing profile."
- Work like PisoPulse (approved 7 Dec 2026): hosted setup first (done); day to day only `npx expo start -c`; email confirmation stays off on hosted until the SMTP provider is set up.

## Open decisions and questions
- Session storage: `src/lib/supabase.ts` is believed to keep the session in plain AsyncStorage (not re-verified in this chat). Decide before the log-in screen goes live (next step 1).
- Account deletion and the profile row: as far as the matched migration lines show, `profiles` has no foreign key to the auth users table, and deleting an auth user left the profile row behind on hosted. `deleted_at`, the nullable username when deleted, and RLS that hides deleted rows fit a soft delete. Read the whole profiles migration to confirm, then design deletion to clear the username, set `deleted_at` and delete the auth user together.
- A test sign-up with `terms_version` set to "draft" was accepted by hosted. Check whether the trigger validates that value before building the sign-up screen.
- Open item 11: form error color. Red is reserved for DNF, so the interim style is an alert icon, ink border and plain text.
- Open item 6, ownership part: what happens to communities or cubemeets an account owns when it is deleted (needs Phase 3).
- Not in the PRD, ask when relevant: resend the confirmation email, and the email confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.

## How Renz wants to work
- One small step at a time, with exact commands, exact file paths and complete file contents. Wait for the result before the next step. He prefers all commands of a step in one copy-paste block.
- Say clearly WHERE each snippet runs: PowerShell in the repo folder, the Supabase dashboard SQL Editor in the browser, or elsewhere. Twice in the last session a SQL statement was pasted into PowerShell because the place was not obvious.
- When asking for several outputs, number them. Renz sometimes sends only some of them, so re-ask the missing ones briefly.
- Create files with PowerShell single-quoted here-strings and `[IO.File]::WriteAllText` with a UTF-8 encoding without BOM, and build full paths with `Join-Path (Get-Location)` because .NET does not follow the PowerShell location. Never put triple backticks inside a code block you give him, and never put backticks inside double-quoted PowerShell strings. Multi-line scripts work well as a here-string saved to the temp folder and run with `powershell -NoProfile -ExecutionPolicy Bypass -File $path`.
- End every step with a "Please send me" list and a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as two separate commands. Check `git diff --stat` before committing scripted edits. Run `npx prettier --write` after scripted edits (Prettier config: LF line endings, print width 100).
- Verify versions and APIs against current docs before using them. Ask to see an existing file before replacing it.
- Never ask for secrets. `.env` stays out of Git. Warn Renz that `npx supabase start` prints keys: run it as `npx supabase start *> $null` when output is not needed. Ask for only the last lines of long errors, and ask him to paste only the requested output (once he pasted a whole transcript back and the terminal re-ran it as commands).
- Do not re-ask approved decisions. "Go with your recommendations" means approved. Ask one question at a time.
- UI work: first READ all the design skills (`frontend-design`, `impeccable` with its `reference/craft-floor.md`, `layout.md`, `typeset.md` and `operate.md`, `design-system`, `brand`, `ui-ux-pro-max`; only `SKILL.md` exists for the last three) and tell Renz which ones were used. Show mockups in chat first with clear hierarchy, 4 px-based spacing, restrained color and tidy organization. No hard offset shadows, no nested cards, no eyebrow labels, no emoji icons, sentence-case copy, 44 px touch targets, 4.5:1 contrast. Headings use Bricolage Grotesque, body uses Instrument Sans. Light mode only.

## Environment notes and known issues
- `supabase/config.jsonc` is the config file. `npx supabase start` does NOT serve Edge Functions: run `npx supabase functions serve` in a second terminal when testing the function locally (the first call after start is slow, about 30 seconds). `npx supabase status -o json` has fields `PUBLISHABLE_KEY`, `SECRET_KEY`, `SERVICE_ROLE_KEY` and `API_URL`; read them in a script and never print them.
- CLI v3 flags: a bare `db push` or `migration list` targets the LOCAL stack. For hosted use `--remote=nkajmynmcusknfmgwlgj` (attach the value with `=`), for example `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` and `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`. Hosted changes ask for confirmation. Run `npx supabase config diff` before any first `config push`: pushing `config.jsonc` would also push email confirmations ON and the local `site_url` to hosted.
- Calling the hosted login function from a script works with only the `apikey` header set to the publishable key (the app `.env` has `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`). The function finds its secret key on hosted.
- Renz PowerShell history is shared with other projects (PisoPulse), so old `delete-account` deploys and `pnpm` lines in it are not CubeMeet.
- After adding a route, restart the dev server (`npx expo start -c`) before `npx tsc --noEmit`, because typed routes are regenerated by the dev server.
- Local confirmation emails appear in Mailpit at `http://127.0.0.1:54324`.
- Emulator-only: "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. If `npx supabase start` fails pulling `postgrest:v17.1`, see ARCHITECTURE.md. Docker Desktop must be running for the local database; stop the stack with `npx supabase stop` when not using it.
- Day to day, run only `npx expo start -c`, because the app uses the hosted project. The local Supabase stack (`npx supabase start *> $null`) is only a test bench for new migrations and their SQL tests before each hosted push; stop it with `npx supabase stop` when not testing.