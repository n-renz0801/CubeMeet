# CubeMeet handoff 15 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part, but they are on disk at `/mnt/user-data/uploads` even when they are not shown in the context, so LIST THAT FOLDER and read from it before asking Renz to paste anything (this worked in the session that wrote this handoff). `CLAUDE.md` and `docs/handoffs/*` may be missing from the upload: ask for them with the command below.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes, the style of the in-app screens)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Profile and settings design", "Decisions made at handoff 15", "Decisions made at handoff 14" and "Findings after handoff 13", hold the newest decisions)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. Handoffs 05 and 10 to 14 are HISTORY: their still-valid working notes are merged into `CLAUDE.md`. Read only the working notes below in addition.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-15.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see CLAUDE.md, section "UI work"): `frontend-design`, `impeccable` with `craft-floor`, `layout`, `typeset` and `operate` (plus `android.md` and `ios.md`), `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run, so apply the rules by hand.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Commits this session (oldest first): 7bce515 (docs: record handoff 15 decisions), then a code commit "feat: profile tab redesign and edit profile screen" and a docs commit for this handoff. `git log` should show those three on top of 13bba56 (docs: handoff 14). If the owner has not committed yet, expect uncommitted changes in `src/components/ui/{back-header,button,text-field}.tsx`, `src/features/auth/{profile-api.ts,signed-in-profile.tsx}`, untracked `src/components/ui/avatar.tsx`, `src/features/auth/edit-profile.tsx`, `src/app/edit-profile.tsx`, and the docs. Stage files by NAME. An untracked `a.out` in the repo root must never be committed.
- `npx tsc --noEmit` clean. `npx expo lint`: 0 errors, 1 warning (see next step 1). Prettier clean. Local `npx supabase test db` was not run this session (no database change; last result 6 files, 65 tests PASS).
- HOSTED: unchanged this session. Six migrations; Edge Functions `account-email` and `login` deployed in their handoff-14 versions; email confirmation ON with Gmail SMTP.

### Done this session
- Phase 2 step 3 closed by two owner decisions: a password reset does NOT sign out other sessions, and the `password_changed` email is NOT enabled. Both deferred (possible future updates).
- Design work for the profile and settings screens. The owner rejected plain mockups, then heavy ink outlines; after comparing three treatments he chose A: tonal, no outlines on content. The full style rules and the layout of all three screens (including the unbuilt Settings screen) are in `docs/DECISIONS_AND_OPEN_ITEMS.md`, section "Profile and settings design". The mockups only existed in chat, so that section is the source of truth.
- Slice 4a built (see IMPLEMENTATION_STATUS): redesigned Profile tab and the Edit profile screen (display name 1 to 40, bio up to 300, counters, Save changes). The owner ran the Android checks (profile tab, edit profile, empty name message, save and refresh, log out) and reported "all worked", without per-check details. Web and iOS untested.

## Next steps, in order
1. Fix the lint warning in `src/features/auth/signed-in-profile.tsx` (react-hooks/exhaustive-deps: `attempt` is flagged as an unnecessary dependency of the `useCallback` inside `useFocusEffect`). The "Try again" link depends on `attempt` changing the callback, so do not just delete it: move the load into a function that `retry` also calls, or reference `attempt` in a way lint accepts, and re-check that Try again still reloads.
2. Slice 4b, the Settings screen (spec in the decisions file):
   - New route `src/app/settings.tsx` (a new route: stop the dev server, run `npx expo start -c`, then `npx tsc --noEmit` in a second terminal) with `BackHeader title="Settings"` and the `surface` background.
   - A gear icon in the Profile tab header next to the bell (`ScreenHeader` needs an optional action prop; use Ionicons `settings-outline`, accessibility label "Settings", 44 px target).
   - Grouped rows (white group, radius 16, rows min height 56, 36 px icon tile with radius 10 and ink at 6 percent, label 16 px, gray chevron, 1 px dividers at ink 8 percent): Terms of Service and Privacy Policy open `/legal/terms` and `/legal/privacy`.
   - "Sign out other devices" expands inline (no modal), calls `supabase.auth.signOut({ scope: "others" })` through a new function in `profile-api.ts`, then shows a green line "Signed out of other devices."; a failure shows `FormError`.
   - Log out as its own group with red (`error`) text, and REMOVE the TEMPORARY Log out block from `signed-in-profile.tsx`.
   - Show the owner a short mockup only if a new pattern appears; the approved patterns need none. Mockups were drawn with the Visualizer widget and Tabler icons, but the app uses Ionicons.
3. Slice 4c: account deletion DESIGN, docs only (open item 6, PRD sections 15 and 18). The structural rule is already decided: the profile row outlives the Auth user; deletion anonymizes the profile in place (username, bio and avatar cleared, `deleted_at` set) and then removes the Auth user, done by one privileged function built later. Write the design (confirmation flow, what is kept, what the person sees) into the decisions file; do not build it.
4. Profile picture upload (last Phase 2 step; may move to Phase 3). Needs a migration: the `profiles` column grant today allows updating only `display_name` and `bio`, so `avatar_path` needs its own grant (or a privileged function) plus an `avatars` bucket with Storage policies and pgTAP tests. The `Avatar` component then shows an image instead of the initial.
5. Optional hardening of `account-email` (warm timing check, `SMTP_FROM`; the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 6, 9, 10, 13, 15; the unseen unread badge; iOS untested for everything; web untested for the new screens and for the unconfirmed log-in redirect.
- Not decided: whether older screens (help rows, auth screens, outlined secondary button) should be softened to match the new tonal style.
- Security notification emails and "sign out other sessions after a reset" are deferred but PRD section 15 lists them: revisit before the public release.
- The save button on Edit profile is below the fields, not pinned: if the keyboard covers the bio field on Android, match how `sign-up.tsx` handles the keyboard (not read this session).
- That the Profile tab refreshes when the Edit profile screen closes relies on `useFocusEffect` firing for a tab screen when a root stack screen above it closes. The Expo docs describe the hook but not this nested case; the owner's "all worked" report covers it only if check 4 (save and refresh) was run, so re-check it if there is doubt.
- Accepted trade-offs from earlier handoffs (owner-mail cooldown, failed resend during the unconfirmed log-in redirect) and a way to ask existing accounts to accept a changed Terms version (not built).

## Working notes (additions)
- Renz cares how the app looks. When he questions a design ("why so plain", "why are the outlines so noticeable"), answer his actual question honestly first (do not overclaim, for example "modern apps have no outlines" was too absolute), then show a revised mockup in chat and, for a style choice, a side-by-side comparison of the options. Ask for approval with ONE tappable question at a time.
- Renz answers "all worked" without per-check details. When a result matters, ask for one line per check.
- Delivery that worked: several file cards into Downloads, then ONE PowerShell block with a `$moves` table (name in Downloads, destination in the repo), a guard that prints `MISSING in Downloads` and does nothing if a file is absent, `Move-Item -Force`, `npx prettier --write` on the touched files and `git status`; then, after a new route, `npx expo start -c` and in a second terminal `npx tsc --noEmit`, `npx expo lint` and `git diff --stat`.
- New or replaced files are file cards; edits to existing docs are a guarded `.ps1` (checks every needle occurs once, keeps CRLF, writes UTF-8 without BOM). A file with the same name as one already in Downloads arrives as `name (1)`, so name cards uniquely (the route file was named `edit-profile-route.tsx` and renamed on the move).
- Lint rules: `react/no-unescaped-entities` (write `&apos;` for an apostrophe in JSX text) and `react-hooks/set-state-in-effect` (set state only inside a promise callback or timer) and `react-hooks/exhaustive-deps` (warning).
- PowerShell variable names are NOT case sensitive. Ask ONE fact per question and number them. Never ask for secrets.
- Hosted tests that need a cooldown reset use the dashboard SQL Editor: `delete from public.account_email_sends;`. A Gmail "+" address of the owner's inbox works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again.
