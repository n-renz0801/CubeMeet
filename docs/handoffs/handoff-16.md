# CubeMeet handoff 16 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part, but they are on disk at `/mnt/user-data/uploads` even when they are not shown in the context, so LIST THAT FOLDER and read from it before asking Renz to paste anything. `CLAUDE.md` and `docs/handoffs/*` may be missing from the upload: ask for them with the command below.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes, the style of the in-app screens)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Account deletion design", "Decisions made in slice 4b", "Profile and settings design", "Decisions made at handoff 15" and "Decisions made at handoff 14", hold the newest decisions)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 6.5, 14, 15 and 18 matter for Phase 2) when a step needs them
4. Handoffs 05 and 10 to 15 are HISTORY: their still-valid working notes are merged into `CLAUDE.md`. Read only the working notes below in addition.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-16.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see CLAUDE.md, section "UI work"): `frontend-design`, `impeccable` with `craft-floor`, `layout`, `typeset` and `operate` (plus `android.md` and `ios.md`), `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run, so apply the rules by hand.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- `git log --oneline` should show, newest first: 7b1251e (docs: record owner approval of the account deletion design), e4de17c (docs: record settings screen (slice 4b) and account deletion design (slice 4c)), 75c8f72 (feat: settings screen with sign out other devices and log out), 2b99879 (fix: remove the exhaustive-deps warning in the profile load), 9b11ded (docs: handoff 15), 0dcdf47, 7bce515, 13bba56. A docs commit for this handoff will sit on top of 7b1251e. The working tree was clean except for an untracked `a.out` in the repo root, which must never be committed. Stage files by NAME.
- `npx tsc --noEmit` clean. `npx expo lint`: 0 errors, 0 warnings (checked after slice 4b). Prettier clean. Local `npx supabase test db` was not run in handoffs 15 and 16 (no database change; last result 6 files, 65 tests PASS).
- HOSTED: unchanged. Six migrations; Edge Functions `account-email` and `login` deployed in their handoff-14 versions; email confirmation ON with Gmail SMTP.

### Done since handoff 15
- Lint warning fixed (2b99879): the profile load is now a `load` function that both the focus effect and "Try again" call; the `attempt` counter is gone.
- Slice 4b, the Settings screen (75c8f72): new route `src/app/settings.tsx`, content in `src/features/auth/settings.tsx`, shared grouped rows in `src/components/ui/settings-group.tsx`, gear icon in `ScreenHeader` (shown on the Profile tab only when signed in), `signOutOtherDevices()` in `profile-api.ts`, Log out moved here and the temporary Log out block removed from `signed-in-profile.tsx`. Renz ran the nine Android checks and reported "all worked, all looked well" (no per-check detail).
- Slice 4c, account deletion DESIGN (docs only, e4de17c and 7b1251e): written into the decisions file ("Account deletion design"), open item 6 marked as designed, and Renz approved all eight proposals as written. Answers he gave to the three questions: deletion is BLOCKED while the person owns a community or an unconcluded Cubemeet until it is handed over; confirmation is the password, then a final warning; registrations in unconcluded Cubemeets are withdrawn as in PRD section 6.5. Nothing is built.

### Deviations from the handoff-15 spec (recorded in the docs)
- Settings has THREE groups (Sign out other devices; Terms of Service and Privacy Policy; Log out), because the legal links navigate and sign-out is an action. Merging the first two is a one-line change.
- The faint dividers start at the label, not at the left edge.
- Known limit: Supabase cannot revoke an access token, so another device may keep working for up to about an hour (default) after "Sign out other devices", although the screen says it will need to log in again.

## Next steps, in order
1. Profile picture upload (the last Phase 2 step; it may move to Phase 3). Start with a short plan and ONE question. It needs:
   - a migration: the `profiles` column grant today allows updating only `display_name` and `bio`, so `avatar_path` needs its own grant (or a privileged function), plus an `avatars` bucket with Storage policies;
   - pgTAP tests (allowed and denied, as anon and authenticated), run with `npx supabase test db`;
   - image picking on the device and the `Avatar` component showing an image instead of the initial;
   - the Architecture note that Edge Functions handle image validation and optimisation: decide whether that is needed now.
   Follow the "Database security pattern" in `docs/ARCHITECTURE.md`. Hosted changes are a separate, deliberate step with `--remote`.
2. Build of account deletion is LATER (one privileged function, per the design). Do not build it unless Renz asks; the roadmap only requires the design in Phase 2.
3. Optional hardening of `account-email` (warm timing check, `SMTP_FROM`; the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15).

## Still open
- NOT verified on a device: "Try again" on the Profile tab after the lint refactor (Renz skipped it, then folded it into Settings check 9 and answered "all worked" without detail). Ask for one line on it, or run it with airplane mode on, then off.
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 9, 10, 13, 15 (open item 6 is designed, not built); the unseen unread badge; iOS untested for everything; web untested for the new screens and for the unconfirmed log-in redirect.
- Not decided: whether older screens (help rows, auth screens, outlined secondary button) should be softened to match the new tonal style.
- Security notification emails and "sign out other sessions after a reset" are deferred (handoff 15 decision) but PRD section 15 lists them: revisit before the public release.
- The save button on Edit profile is below the fields, not pinned: if the keyboard covers the bio field on Android, match how `sign-up.tsx` handles the keyboard.
- The Profile tab refreshing when Edit profile closes relies on `useFocusEffect` firing for a tab screen when a root stack screen above it closes; re-check if there is doubt.
- Accepted trade-offs from earlier handoffs (owner-mail cooldown, failed resend during the unconfirmed log-in redirect) and a way to ask existing accounts to accept a changed Terms version (not built).

## Working notes (additions)
- Renz cares how the app looks. When he questions a design, answer his actual question honestly first (do not overclaim), then show a revised mockup in chat and, for a style choice, a side-by-side comparison. Ask for approval with ONE tappable question at a time. Proposals written into docs are YOUR proposals until he approves them: ask him explicitly, then record the approval.
- Renz answers "all worked" without per-check details. When a result matters, ask for one line per check and say which checks matter most.
- Delivery that worked: several file cards into Downloads, then ONE PowerShell block with a `$moves` table (name in Downloads, destination in the repo), a guard that prints `MISSING in Downloads` and does nothing if a file is absent (and `ALREADY EXISTS` for new files), `Move-Item -Force`, `npx prettier --write` on the touched files and `git status`; then, after a new route, `npx expo start -c` and in a second terminal `npx tsc --noEmit`, `npx expo lint` and `git diff --stat`.
- New or replaced files are file cards; edits to existing docs are a guarded `.ps1` run with `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path` (checks every needle occurs once, all-or-nothing per file, keeps CRLF, writes UTF-8 without BOM, prints OK, SKIPPED or CHANGED). A file with the same name as one already in Downloads arrives as `name (1)`, so name cards uniquely.
- Commit docs steps one at a time: if two docs steps land in the same two files before a commit, the diff mixes them.
- Lint rules: `react/no-unescaped-entities` (write `&apos;` for an apostrophe in JSX text), `react-hooks/set-state-in-effect` (set state only inside a promise callback or timer), `react-hooks/exhaustive-deps` (warning).
- PowerShell variable names are NOT case sensitive. Ask ONE fact per question and number them. Never ask for secrets. Check the current Supabase docs before writing an auth or Storage call.
- Hosted tests that need a cooldown reset use the dashboard SQL Editor: `delete from public.account_email_sends;`. A Gmail "+" address of the owner's inbox works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again.
