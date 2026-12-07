# CubeMeet handoff 03 (5 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md`
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern and local database workflow), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: cc2ef7c. The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed (ask Renz what it is if it matters).
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress. The Phase 2 plan was approved and is recorded in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

### Done in Phase 2
- `profiles` migration (`supabase/migrations/*_profiles.sql`): table, sign-up trigger, RLS, column-level update grants. pgTAP test `supabase/tests/profiles.test.sql`. All 27 database tests pass. Types regenerated. Applied to the LOCAL database only.
- Local auth settings in `supabase/config.jsonc` (CLI v3 uses `config.jsonc`, not `config.toml`): password minimum 8 with `lower_upper_letters_digits`, email confirmations on.
- Login Edge Function `supabase/functions/login` (`verify_jwt` false, `withSupabase` with `auth: "publishable"`): username or email plus password, identical generic error for unknown username, unknown email and wrong password, a 500 ms minimum failure delay (timing gap between real and unknown accounts measured at 2 ms), `email_not_confirmed` only with the correct password, secret key plus the `Sb-Forwarded-For` header for rate limiting. Tested locally with a PowerShell script that is NOT saved in the repo.
- App side: auth session provider (`src/features/auth/auth-provider.tsx`, wraps the app in `src/app/_layout.tsx`), signed-out Profile tab (`src/features/auth/signed-out-profile.tsx`), shared `Button` and `BackHeader` (`src/components/ui`), route group `src/app/(auth)` with TEMPORARY stub screens `login.tsx` and `sign-up.tsx`. `tsconfig.json` excludes `supabase/functions` from the app type check.

### Awaiting verification
- Renz confirmed the Profile tab shows the Log in and Create account buttons and that `tsc` passes. Not explicitly confirmed: that both buttons open their stub screens with a working back arrow, and that the other tabs and the bell look unchanged.
- iOS untested. Web works, but the four tabs appear at the top (open item 10).
- Nothing touches the hosted project yet (see step 5 below).

## Next steps, in order
1. Real log-in screen replacing the stub. Design approved: Option A (labels above bordered fields, inline filled blue Log in button, outlined Create account button under a divider) with Placement 1: a single "Need help logging in?" link under the password field. Generic error message at the top of the form (alert icon, ink border, plain text, no red). Loading state on the button. Call the Edge Function with `supabase.functions.invoke("login", { body: { identifier, password } })`, then `supabase.auth.setSession` with the returned tokens. Handle 401 `invalid_credentials`, 403 `email_not_confirmed`, 429 `rate_limited`, server errors. Check the current supabase-js docs for how `invoke` reports non-2xx responses before writing the code. Show the mockup in chat first only if the design changes.
2. Help screen (route `/help`): two bordered rows, "Reset your password" ("We'll email you a link.") and "Find your username" ("We'll email it to you."), already approved visually.
3. Sign-up screen (username, display name, email, password rules, required Terms and Privacy checkbox; pass `username`, `display_name` and `terms_version` as sign-up metadata, because the database trigger requires them), verify-email screen, forgot-password, forgot-username (Edge Function, same message whether or not the email exists, needs the SMTP provider), legal screens (`src/app/legal/terms` and `privacy`, plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab.
4. Profile and settings screens: edit display name (1 to 40 characters) and bio (300 characters), sign out (current session scope passed explicitly, because the default signs out every device), sign out other sessions, and the account deletion design recorded in the docs (design only).
5. Hosted setup, a separate and deliberate step: free-tier SMTP provider, IP forwarding in the hosted rate-limit settings, redirect URLs, hosted migration push (`--remote`, check CLI v3 flags in the current docs first, never ask for the database password in chat), deploy the Edge Function, mirror the `config.jsonc` auth settings, re-check the login timing numbers on hosted.
6. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved in the Phase 2 conversation (do not re-ask)
- Rate limiting Option A: Supabase built-in per-IP limits with the real user IP forwarded by the function. No custom attempts table for now.
- Free-tier SMTP provider for real auth emails; built-in sender only for local development.
- Profile picture last. A deleted account's username is freed. Terms and Privacy: required checkbox, version and time stored on the profile. Email change is out of Phase 2. Security notifications are email-only. Forgot-username: same message either way, username emailed only if the account exists. Bio limit 300 characters.
- Navigation: visitors can browse logged out; auth screens open on top of the tabs; the Profile tab shows Log in and Create account when signed out.
- Signed-out Profile tab wording: "Log in to see your profile" and "Create an account to build your cubing profile."

## Open decisions and questions
- Session storage: `src/lib/supabase.ts` keeps the session in plain AsyncStorage. Check the current Supabase and Expo docs for the recommended secure storage pattern and ask Renz (with a recommendation) before the log-in screen goes live.
- Open item 11 (new): form error color. Red is reserved for DNF, so the interim style is an alert icon, ink border and plain text.
- Open item 6, ownership part: what happens to communities or cubemeets an account owns when it is deleted (needs Phase 3).
- Not in the PRD, ask when relevant: resend the confirmation email, and the email confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.

## How Renz wants to work
- One small step at a time, with exact commands, exact file paths and complete file contents. Wait for the result before the next step. He prefers all commands of a step in one copy-paste block.
- Create files with PowerShell single-quoted here-strings and `[IO.File]::WriteAllText` with a UTF-8 encoding without BOM. Never put triple backticks inside a code block you give him, and never put backticks inside double-quoted PowerShell strings.
- End every step with a "Please send me" list and a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as two separate commands. Check `git diff --stat` before committing scripted edits. Run `npx prettier --write` after scripted edits (Prettier config: LF line endings, print width 100).
- Verify versions and APIs against current docs before using them. Ask to see an existing file before replacing it.
- Never ask for secrets. `.env` stays out of Git. Warn Renz that `npx supabase start` prints keys: run it as `npx supabase start *> $null` when output is not needed. Ask for only the last lines of long errors, and ask him to paste only the requested output (once he pasted a whole transcript back and the terminal re-ran it as commands).
- Do not re-ask approved decisions. "Go with your recommendations" means approved. Ask one question at a time.
- UI work: first READ all the design skills (`frontend-design`, `impeccable` with its `reference/craft-floor.md`, `layout.md`, `typeset.md` and `operate.md`, `design-system`, `brand`, `ui-ux-pro-max`; only `SKILL.md` exists for the last three) and tell Renz which ones were used. Show mockups in chat first with clear hierarchy, 4 px-based spacing, restrained color and tidy organization. No hard offset shadows, no nested cards, no eyebrow labels, no emoji icons, sentence-case copy, 44 px touch targets, 4.5:1 contrast. Headings use Bricolage Grotesque, body uses Instrument Sans. Light mode only.

## Environment notes and known issues
- `supabase/config.jsonc` is the config file. `npx supabase start` does NOT serve Edge Functions: run `npx supabase functions serve` in a second terminal when testing the function (the first call after start is slow, about 30 seconds). `npx supabase status -o json` has fields `PUBLISHABLE_KEY`, `SECRET_KEY`, `SERVICE_ROLE_KEY` and `API_URL`; read them in a script and never print them.
- After adding a route, restart the dev server (`npx expo start -c`) before `npx tsc --noEmit`, because typed routes are regenerated by the dev server.
- Local confirmation emails appear in Mailpit at `http://127.0.0.1:54324`.
- Emulator-only: "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. If `npx supabase start` fails pulling `postgrest:v17.1`, see ARCHITECTURE.md. Docker Desktop must be running for the local database; stop the stack with `npx supabase stop` when not using it.