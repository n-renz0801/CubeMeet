# CubeMeet handoff 10 (7 Dec 2026)

> Historical handoff. The still-valid working notes are merged into CLAUDE.md; the current state is in the newest handoff and in docs/IMPLEMENTATION_STATUS.md.

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (in earlier sessions `PRD.md`, `DECISIONS_AND_OPEN_ITEMS.md`, `CLAUDE.md` and `handoff-05.md` did not arrive at first), so check what you actually have, and ask Renz to paste the rest.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made at handoff 10" and "Decisions made at the SMTP step", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern, local database workflow, how to regenerate types), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md`: its sections "How Renz wants to work" and "Environment notes and known issues" still apply unchanged. The working notes in THIS file replace the working notes of handoffs 07, 08 and 09.

Ask Renz at the start to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-10.md", "docs\DECISIONS_AND_OPEN_ITEMS.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see handoff-05 "How Renz wants to work"); in the last session only `frontend-design` was read, because the screens reused approved patterns.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: b15e571 ("feat: local email templates that show the one-time code"). The handoff commit comes after it, so `git log` should show a newer commit on top. Earlier commits of this session: efb07e6 (forgot-password screens), 65c8f67 (docs), 071959d (legal screens), fe0a0d7 (docs), b6a1827 (docs: SMTP and confirmation).
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- The local Supabase stack is probably RUNNING (it was restarted for a template check and a throwaway local account `local_check` / `local-check@example.com` exists on the LOCAL stack only). Stop it with `npx supabase stop` when not testing migrations or emails. The Expo dev server may still be running too.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress.

### Done since handoff 09 (all committed; tsc, expo lint and Prettier passed where code changed)
- Forgot-password with a code (efb07e6): `src/app/(auth)/forgot-password.tsx`, `src/app/(auth)/reset-password.tsx`, `src/features/auth/reset-password-api.ts`, help row now says "We'll email you a code." Calls: `resetPasswordForEmail`, `verifyOtp` with `type: "recovery"`, `updateUser({ password })`. Send step shows the same next screen whether or not the email has an account (only rate-limit and network errors are shown). The code works once; a retry after an accepted code only sets the password.
- Legal screens as DRAFTS (071959d): `src/app/legal/terms.tsx` and `privacy.tsx` render `src/features/legal/legal-screen.tsx`; texts, draft notice and `LEGAL_VERSION` (`2026-12-07-draft`) live in `src/features/legal/legal-content.ts`; `TERMS_VERSION` in `sign-up-api.ts` equals it; Terms and Privacy Policy links on the signed-out Profile tab.
- Hosted dashboard work, no repo files (recorded in the docs): custom SMTP with Gmail (dedicated account `cubemeet.app.official@gmail.com`, 2-Step Verification, app password kept only in the dashboard, host `smtp.gmail.com`, port 587); Email OTP length changed from 8 to 6; expiry 3600 s; "Confirm sign up" and "Reset password" templates edited to show `{{ .Token }}`; email confirmation turned ON.
- Local email templates (b15e571): `supabase/templates/confirmation.html` updated, `supabase/templates/recovery.html` new, `auth.email.template.confirmation` and `recovery` active in `supabase/config.jsonc` with `content_path` form `./supabase/templates/<file>.html` (the form shown in the generated config comment).

### Awaiting verification
- iOS is untested for everything. On iOS 26 and later the system draws the tab bar background.
- Reported by Renz only as "all good", without detail: a real forgot-password code end to end, and a real sign-up code with confirmation on (wrong code, real code, resend). NOT reported: where the app lands after a successful reset (`leaveAuthFlow` uses `router.dismissAll()` when `canDismiss()`, else `replace("/")`, and `(auth)/_layout.tsx` was never read); the result of Resend; the message of a log-in with an unconfirmed account (not tried); the local Mailpit check of the new templates (the signup call ran, the result was not reported); the local recovery template (never triggered).
- Reported: signing up again with an ALREADY REGISTERED email (hosted, confirmation on) goes to the verify-email screen and NO email arrives. The screen then says "We sent a 6-digit code to [email]", which is untrue. Fix approved, see step 1.
- Not triggered yet: the weak-password server message, the 429 message and the lost-connection message of sign-up and reset. Unseen: the unread badge on the bell. Open items 9 (orange contrast), 10 (web tab position), 13 (terms_version rule: date string in one constant, applied; final value at publication), 14 (sign-up messages with confirmation on) and 15 (domain and a real email provider before launch) are open.
- THREE hosted test accounts probably exist and must be deleted (auth user and leftover profile row) before the app is shared: `testcuber0801`, `signup_check_1`, and one created for the confirmation check (username not reported, probably `signup_check_2`; ask Renz).
- A person who signed up but never confirmed gets "email not confirmed" at log-in, and the login function does not know their email address. Later, send them to the verify-email screen.
- `npx supabase config diff` (run 7 Dec 2026) shows hosted and local differ: `auth.site_url` (hosted `http://localhost:3000`), `auth.additional_redirect_urls`, `auth.email.max_frequency` (hosted 1 minute, local 1 s), the whole hosted `auth.email.smtp` block (remote-only), `auth.mfa.totp` enroll and verify (hosted true), `auth.sms.enable_confirmations` (hosted true), `db.pooler` sizes, `storage.vector`. NEVER run `config push` without reading the diff: it would overwrite hosted settings, and the SMTP block exists only on hosted.

## Next steps, in order
1. Verify-email wording, option B (APPROVED by Renz, do not re-ask). In `src/app/(auth)/verify-email.tsx`: change the body text to "If this email can start a new account, we sent a 6-digit code to it." (keep the email shown in semibold and use `OTP_LENGTH`), and add a line "Already have an account? Log in" with a 44 px link under the Resend button that goes to `/login` (`router.replace`). Keep the "Use a different email" row and the no-email fallback. No new route, so no restart needed. Ask Renz to paste `src/app/(auth)/verify-email.tsx` first. Test on web and Android: a new sign-up, and a sign-up with an already registered email (no email arrives, the Log in line gives the way out). Docs: record the finished step, one docs script.
2. Ask Renz for the unreported one-line facts above (landing after reset, Resend result, unconfirmed log-in message, Mailpit check, third test account name) and record them. Ask them as separate short questions: a plain "all good" hid details in the last session.
3. Forgot-username: an Edge Function that gives the SAME message whether or not the email exists and emails the username only if an account exists; replaces the stub `src/app/(auth)/forgot-username.tsx`. It sends through the same Gmail account, so verify against the CURRENT docs how an Edge Function can send SMTP mail (library, ports, secrets via `supabase secrets set`), keep timing equal in both cases like the login function, and look at `supabase/functions/login` for how it already finds an account. The Gmail app password must never be typed into chat: Renz sets it himself (a `Read-Host -AsSecureString` prompt in a script, or the dashboard). Locally, emails go to Mailpit only if the function uses the local SMTP port (`local_smtp.smtp_port` is commented out in `config.jsonc`). Gmail allows about 500 recipients per day.
4. Decide whether a password reset should sign out other sessions, and check the `password_changed` notification: the local `config.jsonc` has a commented `auth.email.notification.password_changed` block (enabled, subject, `content_path`), so it exists as a Supabase setting; check the hosted dashboard for it.
5. Profile and settings screens: edit display name (1 to 40 characters) and bio (300), sign out other sessions, Terms and Privacy links on the signed-in profile (decide), and the account deletion design (design only; soft delete as recorded).
6. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

Before the app is shared: delete the test accounts, review the legal drafts and check each claim against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15).

## Decisions approved (do not re-ask)
- Everything listed under "Decisions approved" in `docs/handoffs/handoff-05.md`, and everything in `docs/DECISIONS_AND_OPEN_ITEMS.md` after handoff 05, including: the sign-up design, the password checklist, the `invalid` prop, the one-time CODE for email confirmation and for password reset, Gmail SMTP with the dedicated account, OTP length 6, the date-based `LEGAL_VERSION` with the "-draft" ending, and verify-email option B.
- The test accounts stay for testing and are deleted before the app is shared.

## Open decisions and questions
- Whether a reset should sign out other sessions (step 4).
- Open items 6 (ownership part of account deletion, needs Phase 3), 9, 10, 13, 14 and 15, the unseen unread badge, and iOS testing.
- A way to ask existing accounts to accept a changed Terms version (not built; decide when the texts are first published).

## Working notes
- Design skills (read ALL before any UI work, tell Renz which were used): `frontend-design`, `impeccable` (`SKILL.md`, `craft-floor.md`, `layout.md`, `typeset.md`, `operate.md`), `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run here: apply the rules by hand. This is Operate mode: familiar patterns, fixed type scale, no decoration, no nested cards, 4 px spacing, 44 px targets, color never the only signal.
- Delivery pattern that worked all session: create the files, present them (Renz downloads the file cards into his Downloads folder), then ONE PowerShell block: `Test-Path` on the new destinations (expect False), `Move-Item -Force -LiteralPath "$dl\name" -Destination (Join-Path $root "path")`, `npx prettier --write` on the files, then `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` or `git status`. Stage files by NAME so `a.out` is never committed. After adding a route or changing `tailwind.config.js`, ask him to stop the dev server, run `npx expo start -c`, and run `tsc` in a second terminal.
- Edits to existing files go through a guarded `.ps1` script delivered as a file (a `Replace-Once` style helper: changes the text only when the needle occurs exactly once, prints OK or SKIPPED, remembers CRLF, edits with LF, writes UTF-8 without BOM). Docs are edited the same way, one docs script per finished step, run with `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`, then `git diff --stat`. A multi-line script PASTED into the console does NOT stop after `throw`, so never rely on that.
- Renz once uploaded a text file containing only a file name instead of downloading the file card. Say plainly: "download the file card, it lands in Downloads".
- Lint rule `react-hooks/set-state-in-effect`: do not call a state setter directly in an effect body. Set state inside a promise or timer callback, or derive values while rendering.
- Components in `src/components/ui`: `Button` (variants primary and secondary, props `loading` and `disabled`), `TextField` (props `error`, `invalid`, `success`, `hint`, `isPassword`, `inputRef`), `FormError`, `CheckboxField`, `RuleChecklist` (props `rules`, `failed`), `BackHeader`, `ScreenHeader`. Reuse them. Components needing plain color strings keep mirrored constants (`ink`, `error`, `success`).
- Renz tests quickly and answers briefly ("all good"). He often commits before reporting the checks. Ask for specific one-line facts when they matter. He answers short tappable questions well (use `ask_user_input_v0` for one choice). Keep replies short and numbered when asking for several outputs, and end each step with a "Please send me" list and a git add/commit checkpoint.
- Never ask for secrets. The Gmail app password and Supabase keys stay out of chat. Warn that `npx supabase start` prints keys: run it as `npx supabase start *> $null`.
- The hosted CLI can fail the first time with `TransportError`; run the same command again.
- Search the web for facts that change (provider limits, Supabase and Expo docs) before relying on memory.
