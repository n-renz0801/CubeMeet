# CubeMeet handoff 09 (7 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (in the last session `PRD.md` and `DECISIONS_AND_OPEN_ITEMS.md` did not arrive at first), so check what you actually have, and ask Renz to paste the rest.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made after handoff 08" and earlier ones, hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern, local database workflow, how to regenerate types), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md`: its sections "How Renz wants to work" and "Environment notes and known issues" still apply unchanged. The working notes in THIS file replace the working notes of handoffs 07 and 08.

Ask Renz at the start to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-09.md", "docs\DECISIONS_AND_OPEN_ITEMS.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 5f65d26 (docs). The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- The local Supabase stack may still be running (stop it with `npx supabase stop` when not testing migrations). The Expo dev server may still be running too.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress.

### Done since handoff 08 (all committed, all passed tsc, expo lint and Prettier)
- Password field redesign (8202423, 31285fa): two-column checklist with short labels, no title, failed-submit state (unmet rules red with an alert icon, red field border through the new `invalid` prop on `TextField`, no sentence), `PASSWORD_HINT` removed. Checked on Android by Renz.
- Minimal sign out (bbb6fb3): signed-in Profile tab (`src/features/auth/signed-in-profile.tsx`, `profile-api.ts`), Log out with `signOut({ scope: "local" })`. Checked on Android by Renz.
- Verify-email screen with a confirmation CODE instead of a link (2bc2989): `src/app/(auth)/verify-email.tsx`, `src/features/auth/verify-email-api.ts` (`verifyOtp` with `type: "email"`, `resend` with `type: "signup"`, `OTP_LENGTH` 6), template file `supabase/templates/confirmation.html`, new `disabled` prop on `Button`, sign-up now goes to `/verify-email` when confirmation is on. Checked on WEB only.
- Docs updated (2ccf509, 5f65d26 and the handoff commit).

### Awaiting verification
- iOS is untested for everything. On iOS 26 and later the system draws the tab bar background.
- Verify-email was checked on web only (not Android), and a REAL code has never been entered: hosted has email confirmation off. Unverified in practice: `verifyOtp` with `type: "email"` for a signup code, that `OTP_LENGTH` 6 matches the hosted setting, and the resend path. Test all of it at the SMTP step.
- Not triggered yet: the weak-password server message, the 429 message and the lost-connection message of sign-up. With email confirmation on, sign-up messages must be re-checked (open item 14).
- Unseen: the unread badge on the bell. Open items 9 (orange contrast), 10 (web tab position), 13 (real `terms_version` rule) and 14 are still open. The hosted password rules were set by hand in the dashboard.
- TWO hosted test accounts exist and must be deleted (auth user and leftover profile row) before the app is shared: `testcuber0801` and `signup_check_1`.
- Open: a person who signed up but never confirmed gets "email not confirmed" at log-in, and the login function does not know their email address. Later, send them to the verify-email screen.

## Next steps, in order
1. Forgot-password with a code (design APPROVED, do not re-ask; see "Decisions made after handoff 08" in `docs/DECISIONS_AND_OPEN_ITEMS.md`). Two screens, `/forgot-password` (email, Send code; replaces the temporary stub) and `/reset-password?email=...` (code, new password with the same checklist and `invalid` border as sign-up, Reset password, Resend code with a 60 second cooldown, "Use a different email"). Same screen and wording whether or not the email has an account. Planned calls: `resetPasswordForEmail`, `verifyOtp` with `type: "recovery"`, `updateUser({ password })`. Verify these against the CURRENT Supabase docs first (and whether `resetPasswordForEmail` reveals if an account exists). Also change the help screen hint "We'll email you a link." to "We'll email you a code." Ask Renz to paste `src/app/(auth)/help.tsx`, `src/app/(auth)/forgot-password.tsx`, and (for reuse) `src/features/auth/sign-up-api.ts`, `src/app/(auth)/verify-email.tsx` and `src/features/auth/verify-email-api.ts` first. Show a short text mockup of any visual change that differs from the approved one. After adding routes, restart `npx expo start -c` before `tsc`. Docs: record the finished step, one docs script, as before.
2. Legal screens (replace the `/legal/terms` and `/legal/privacy` stubs: plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab. Decide the real `terms_version` rule (open item 13).
3. Free-tier SMTP provider (verify its limits in current docs), then the email templates: hosted dashboard "Confirm sign up" and "Reset password" showing `{{ .Token }}`, and the local `auth.email.template.confirmation` and `recovery` entries (`subject` and `content_path`) in `supabase/config.jsonc` (restart the local stack; check the exact relative path form in the current docs). Check `otp_length` and `otp_expiry` on hosted. Then turn email confirmation ON on hosted, test a real code end to end, and re-check the sign-up messages (open item 14). Run `npx supabase config diff` before any `config push`: pushing `config.jsonc` would also push the local `site_url` to hosted.
4. Forgot-username: an Edge Function that gives the same message whether or not the email exists and emails the username only if an account exists; replaces the stub.
5. Profile and settings screens: edit display name (1 to 40 characters) and bio (300), sign out other sessions, and the account deletion design (design only; soft delete as recorded). Check whether the `password_changed` security notification exists and whether a reset should sign out other sessions.
6. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved (do not re-ask)
- Everything listed under "Decisions approved" in `docs/handoffs/handoff-05.md`, and everything in `docs/DECISIONS_AND_OPEN_ITEMS.md` after handoff 05, including: the sign-up design, the password checklist redesign, the `invalid` prop, the minimal sign out before verify-email, the one-time CODE for email confirmation and for password reset, the order change (forgot-username after the SMTP provider).
- Both test accounts stay for testing and are deleted before the app is shared.

## Open decisions and questions
- Whether a reset should sign out other sessions (see step 5).
- Open items 6 (ownership part of account deletion, needs Phase 3), 9, 10, 13 and 14, the unseen unread badge, and iOS testing.
- The SMTP provider choice (nothing chosen yet).

## Working notes
- Design skills (read before any UI work, tell Renz which were used): `frontend-design`, `impeccable` (`SKILL.md`, `craft-floor.md`, `layout.md`, `typeset.md`, `operate.md`), `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run here: apply the rules by hand. This is Operate mode: familiar patterns, fixed type scale, no decoration, no nested cards, 4 px spacing, 44 px targets, color never the only signal.
- Delivery pattern that worked all session: create the files, present them (Renz downloads the file cards into his Downloads folder), then ONE PowerShell block: `Test-Path` on the new destinations (expect False), `Move-Item -Force -LiteralPath "$dl\name" -Destination (Join-Path $root "path")`, `npx prettier --write` on the files, then `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` or `git status`. Stage files by NAME so `a.out` is never committed. After adding a route or changing `tailwind.config.js`, ask him to stop the dev server, run `npx expo start -c`, and run `tsc` in a second terminal.
- Renz once uploaded a text file containing only a file name instead of downloading the file card. Say plainly: "download the file card, it lands in Downloads".
- Docs are edited with a guarded `.ps1` script delivered as a file and run with `powershell -NoProfile -ExecutionPolicy Bypass -File $script -RepoPath (Get-Location).Path`. The script reads the doc, remembers CRLF, edits with LF through a `Replace-Once` helper (changes the text only when the needle occurs exactly once, prints OK or SKIPPED), and writes back with the same endings. A multi-line script PASTED into the console does NOT stop after `throw`, so never rely on that. Then `git diff --stat` should show only added lines (plus the few changed ones).
- Lint rule `react-hooks/set-state-in-effect`: do not call a state setter directly in an effect body. Set state inside a promise or timer callback, or derive values while rendering.
- New components in `src/components/ui`: `Button` (variants primary and secondary, props `loading` and `disabled`), `TextField` (props `error`, `invalid`, `success`, `hint`, `isPassword`, `inputRef`), `FormError`, `CheckboxField`, `RuleChecklist`, `BackHeader`. Reuse them. Components needing plain color strings keep mirrored constants (`ink`, `error`, `success`).
- Renz tests quickly and answers briefly ("all good"). He often commits before reporting the checks. He answers short tappable questions well (use `ask_user_input_v0` for one choice). Keep replies short and numbered when asking for several outputs, and end each step with a "Please send me" list and a git add/commit checkpoint.
- The hosted CLI can fail the first time with `TransportError`; run the same command again.
