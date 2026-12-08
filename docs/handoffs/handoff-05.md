# CubeMeet handoff 05 (7 Dec 2026)

> Historical handoff. The still-valid working notes are merged into CLAUDE.md; the current state is in the newest handoff and in docs/IMPLEMENTATION_STATUS.md.

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Notes from 7 Dec 2026" and "Decisions made after handoff 04", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern and local database workflow), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 4fec42e. The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress. Hosted setup is DONE.

### Done in Phase 2
- `profiles` migration, service role access migration, local auth settings in `supabase/config.jsonc`, login Edge Function `supabase/functions/login` (request body `{ identifier, password }`; 200 `{ session }`; 401 `invalid_credentials`, 403 `email_not_confirmed`, 429 `rate_limited`, 400 `bad_request`, 405, 500 `server_error`, 502), hosted setup and hosted login checks: all as described in `docs/IMPLEMENTATION_STATUS.md`. Hosted holds no test data.
- Auth session provider (`src/features/auth/auth-provider.tsx`), signed-out Profile tab, shared `Button` and `BackHeader`, route group `src/app/(auth)`.
- Secure session storage (open item 12, resolved, commit f8baff1): on Android and iOS the session is AES-256 encrypted in AsyncStorage and the key is kept in expo-secure-store (`src/lib/auth-storage.native.ts`); on web `src/lib/auth-storage.ts` leaves the storage undefined so supabase-js uses the browser localStorage. `aes-js` is pinned to exactly 3.1.2 (the code uses the 3.x API). A stored session that cannot be decrypted is deleted and treated as signed out.
- Log-in screen (commit 547e7eb): `src/app/(auth)/login.tsx`, `src/features/auth/login-api.ts` (calls `supabase.functions.invoke("login", ...)`, maps the HTTP status of a `FunctionsHttpError` to a message, then `supabase.auth.setSession`), shared `TextField` (label, error line, show or hide eye for passwords) and `FormError` in `src/components/ui`. Design: Option A with recovery link placement 1, plus a show or hide eye on the password field. "Create account" uses `router.replace("/sign-up")`. `src/app/(auth)/help.tsx` is a TEMPORARY stub.
- Error color (open item 11, resolved): a separate `error` token in `tailwind.config.js` with the same value as the DNF red (`#C62828`), used for the error text, the alert icon and the field border. Components that need a plain color string keep a mirrored constant (`form-error.tsx`, `text-field.tsx`).
- Checked on Android and web: layout, empty-field messages, wrong-password message in red, loading state on the button, the eye toggle, the help link and the back arrow. `prettier`, `expo lint` and `tsc --noEmit` pass.

### Awaiting verification
- A SUCCESSFUL log-in has never been tested, because hosted has no account and the sign-up screen is still a stub. Also untested: that the session survives fully closing and reopening the app (Android first), and what the Profile tab shows once signed in (`src/app/(tabs)/profile.tsx` was not re-read in the last chat; a signed-in view may not exist yet).
- `login-api.ts` maps ANY 401 to "Wrong username, email or password". A 401 from the Supabase gateway (for example if the `Authorization` header that `invoke` sends with the publishable key were refused) would look identical, so the wrong-password test did not fully prove the function accepts the app's call. Confirm with a real account, and consider also reading the JSON `error` code from the response body.
- iOS untested. Web works, but the four tabs appear at the top (open item 10).
- The hosted password rules were set by hand in the dashboard and confirmed only by behavior.
- The unread badge on the bell has not been seen on screen.

## Next steps, in order
1. Test account on hosted, then check a real log-in. Give Renz a PowerShell script (run from the temp folder, not committed) that signs up through the hosted Auth endpoint with the publishable key from `.env` and the metadata the database trigger requires (`username`, `display_name`, `terms_version`). Email confirmation is OFF on hosted, so the account can log in at once. Ask for the password with `Read-Host -AsSecureString` so it never appears in the transcript. Then check: log in by username and by email, the screen closes back to the tabs, the session survives closing and reopening the app, and what the Profile tab shows. Afterwards remove the test account (the auth user, and its profile row, which deleting the auth user leaves behind).
2. Help screen (route `/help`, replacing the stub): two bordered rows, "Reset your password" ("We'll email you a link.") and "Find your username" ("We'll email it to you."), already approved visually.
3. Sign-up screen (username, display name, email, password rules, required Terms and Privacy checkbox; pass `username`, `display_name` and `terms_version` as sign-up metadata, because the database trigger requires them), verify-email screen, forgot-password, forgot-username (Edge Function, same message whether or not the email exists), legal screens (`src/app/legal/terms` and `privacy`, plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab. Set up the free-tier SMTP provider and turn email confirmation on (hosted) before sharing the app.
4. Profile and settings screens: edit display name (1 to 40 characters) and bio (300 characters), sign out (current session scope passed explicitly, because the default signs out every device), sign out other sessions, and the account deletion design recorded in the docs (design only; see the soft delete finding below).
5. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved (do not re-ask)
- Rate limiting Option A: Supabase built-in per-IP limits with the real user IP forwarded by the function. No custom attempts table for now.
- Free-tier SMTP provider for real auth emails; built-in sender only for local development.
- Profile picture last. A deleted account's username is freed. Terms and Privacy: required checkbox, version and time stored on the profile. Email change is out of Phase 2. Security notifications are email-only. Forgot-username: same message either way, username emailed only if the account exists. Bio limit 300 characters.
- Navigation: visitors can browse logged out; auth screens open on top of the tabs; the Profile tab shows Log in and Create account when signed out. Signed-out Profile tab wording: "Log in to see your profile" and "Create an account to build your cubing profile."
- Work like PisoPulse: hosted setup first (done); day to day only `npx expo start -c`; email confirmation stays off on hosted until the SMTP provider is set up.
- Secure session storage option A and error color option A (see above). Log-in screen design including the show or hide eye.

## Open decisions and questions
- Account deletion and the profile row: as far as the matched migration lines show, `profiles` has no foreign key to the auth users table, and deleting an auth user left the profile row behind on hosted. `deleted_at`, the nullable username when deleted, and RLS that hides deleted rows fit a soft delete. Read the whole profiles migration to confirm, then design deletion to clear the username, set `deleted_at` and delete the auth user together.
- A test sign-up with `terms_version` set to "draft" was accepted by hosted. Check whether the trigger validates that value before building the sign-up screen.
- Open item 6, ownership part: what happens to communities or cubemeets an account owns when it is deleted (needs Phase 3).
- Not in the PRD, ask when relevant: resend the confirmation email, and the email confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.

## How Renz wants to work
- One small step at a time, with exact commands, exact file paths and complete file contents. Wait for the result before the next step. He prefers all commands of a step in one copy-paste block.
- Say clearly WHERE each snippet runs: PowerShell in the repo folder, the Supabase dashboard SQL Editor in the browser, or elsewhere.
- When asking for several outputs, number them. Renz sometimes sends only some of them, so re-ask the missing ones briefly.
- Create files with PowerShell single-quoted here-strings and `[IO.File]::WriteAllText` with a UTF-8 encoding without BOM, and build full paths with `Join-Path (Get-Location)` because .NET does not follow the PowerShell location. Never put triple backticks inside a code block you give him, and never put backticks inside double-quoted PowerShell strings. A single-quoted here-string cannot contain another one (its closing line ends it), so scripts that need a nested one are split. Multi-line scripts work well as a here-string saved to the temp folder and run with `powershell -NoProfile -ExecutionPolicy Bypass -File $path`. For edits to existing files, use a script that stops without changing the file unless the old text is found exactly once.
- End every step with a "Please send me" list and a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as two separate commands. Check `git diff --stat` before committing scripted edits. Run `npx prettier --write` after scripted edits (Prettier config: LF line endings, print width 100). Stage files by name so `a.out` is never committed. The LF to CRLF warnings from Git are harmless.
- Verify versions and APIs against current docs before using them. Ask to see an existing file before replacing it.
- Never ask for secrets. `.env` stays out of Git. Warn Renz that `npx supabase start` prints keys: run it as `npx supabase start *> $null` when output is not needed. Ask for only the last lines of long errors, and ask him to paste only the requested output.
- Do not re-ask approved decisions. "Go with your recommendations" means approved. Ask one question at a time.
- UI work: first READ all the design skills (`frontend-design`, `impeccable` with its `reference/craft-floor.md`, `layout.md`, `typeset.md` and `operate.md`, `design-system`, `brand`, `ui-ux-pro-max`; only `SKILL.md` exists for the last three) and tell Renz which ones were used. Show mockups in chat first with clear hierarchy, 4 px-based spacing, restrained color and tidy organization. No hard offset shadows, no nested cards, no eyebrow labels, no emoji icons, sentence-case copy, 44 px touch targets, 4.5:1 contrast. Headings use Bricolage Grotesque, body uses Instrument Sans. Light mode only.

## Environment notes and known issues
- `supabase/config.jsonc` is the config file. `npx supabase start` does NOT serve Edge Functions: run `npx supabase functions serve` in a second terminal when testing the function locally (the first call after start is slow, about 30 seconds). `npx supabase status -o json` has fields `PUBLISHABLE_KEY`, `SECRET_KEY`, `SERVICE_ROLE_KEY` and `API_URL`; read them in a script and never print them.
- CLI v3 flags: a bare `db push` or `migration list` targets the LOCAL stack. For hosted use `--remote=nkajmynmcusknfmgwlgj` (attach the value with `=`), for example `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` and `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`. Hosted changes ask for confirmation. Run `npx supabase config diff` before any first `config push`: pushing `config.jsonc` would also push email confirmations ON and the local `site_url` to hosted.
- Calling the hosted login function from a script works with only the `apikey` header set to the publishable key (the app `.env` has `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`). The function finds its secret key on hosted.
- Renz PowerShell history is shared with other projects (PisoPulse), so old `delete-account` deploys and `pnpm` lines in it are not CubeMeet.
- After adding a route or changing `tailwind.config.js`, restart the dev server (`npx expo start -c`), and run `npx tsc --noEmit` after the restart because typed routes are regenerated by the dev server.
- 6 npm audit vulnerabilities exist from the Expo template; never run `npm audit fix --force`.
- Local confirmation emails appear in Mailpit at `http://127.0.0.1:54324`.
- Emulator-only: "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. If `npx supabase start` fails pulling `postgrest:v17.1`, see ARCHITECTURE.md. Docker Desktop must be running for the local database; stop the stack with `npx supabase stop` when not using it.
- Day to day, run only `npx expo start -c`, because the app uses the hosted project. The local Supabase stack is only a test bench for new migrations and their SQL tests before each hosted push.