# CubeMeet handoff 14 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (in every session so far some of `PRD.md`, `DECISIONS_AND_OPEN_ITEMS.md`, `CLAUDE.md` and the old handoffs were missing from the visible context at first; the docs files were on disk at `/mnt/user-data/uploads` although not always shown in the context, so LIST THAT FOLDER and read from it before asking Renz to paste anything). `CLAUDE.md` and `docs/handoffs/*` may be missing from the upload: ask for them with the command below.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made at handoff 14", "Findings after handoff 13", "Decisions made at handoff 13" and "Decisions made at handoff 12", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. Handoffs 05 and 10 to 13 are HISTORY: their still-valid working notes are merged into `CLAUDE.md` (sections "Working style details", "Delivery pattern", "UI work" and "Environment notes"). Read only the working notes below in addition.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-14.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see CLAUDE.md, section "UI work"): `frontend-design`, `impeccable` with `craft-floor`, `layout`, `typeset` and `operate`, `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run, so apply the rules by hand. No UI work was done in the session that wrote this handoff beyond small edits to existing screens.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Commits this session (newest first): e9848f1 (fix: send an unconfirmed account to the verify-email screen from log-in), 0dc3d64 (docs: record forgot-username deploy and checks), 44e0d6b and b7d34f9 (handoff 13 docs). The handoff 14 commit comes after them, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root (never commit it). If Renz did not commit the docs step, expect uncommitted `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` and `docs/handoffs/handoff-14.md`. Stage files by NAME.
- `tsc`, `expo lint` and Prettier were clean after the last code change. Local `npx supabase test db`: 6 files, 65 tests PASS (no database change this session). The local stack may be running (`npx supabase stop` when not testing).
- HOSTED: six migrations. Both Edge Functions are deployed in their NEW versions: `account-email` (field `kind`, forgot-username email) and `login` (the 403 `email_not_confirmed` answer now also carries the account's `email`). `account-email` has secrets `SMTP_USER` and `SMTP_PASS`, no `SMTP_FROM`. Email confirmation is ON; Gmail SMTP.
- The first hosted CLI call often fails with `TransportError`; run the same command again.

### Done this session
- Deployed `account-email` with `kind` and tested it on hosted with a script: `forgot_username` for a confirmed address sent one "Your CubeMeet username" email (Inbox, correct, readable); the repeat sent nothing; an unknown address sent nothing; a call without `kind` still sent the sign-up owner email; an invalid `kind` returned 400.
- Forgot-username screen checked on WEB and ANDROID (validation messages, real send and email, "Use a different email" keeps the typed address, "Back to log in" lands on log-in and its back arrow goes to the help screen). Lost-connection check skipped by the owner. iOS untested.
- Fixed the unconfirmed log-in defect (open item 14 is now resolved): the `login` function returns `email` in its 403 answer, only after Auth accepted the password; `login-api.ts` reads it (`LoginResult` has an optional `email`); `login.tsx` calls `resendSignupCode` and then `router.replace` to `/verify-email` with `email` and `from: "login"`; `verify-email.tsx` shows "Your email isn't confirmed yet. We sent a 6-digit code to [email]." and hides the "Use a different email" and "Already have an account? Log in" links when `from` is `login`. Checked on ANDROID with a new unconfirmed hosted account (`unconf_test`): a wrong password gave the generic message, the correct password opened the verify-email screen, two code emails existed (sign-up and log-in resend), the links were hidden, the code signed the account in and the Profile tab showed `@unconf_test`. Web and iOS untested for this flow. The 403 versus 401 status was not read directly with a script, only through the app messages.

## Next steps, in order
1. Commit the docs of this handoff if not yet committed.
2. Optional hardening of `account-email`: a warm timing check (alternate a known and an unknown address, about 10 rounds, compare medians, as was done for the login function), and decide whether to set `SMTP_FROM` so the sender shows as "CubeMeet" (the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).
3. Decide whether a password reset should sign out other sessions, and check the `password_changed` notification (commented block `auth.email.notification.password_changed` in `supabase/config.jsonc`; check the hosted dashboard).
4. Profile and settings screens (display name 1 to 40, bio 300, sign out other sessions, Terms and Privacy links on the signed-in profile, account deletion design only). Read the design skills first and show a mockup in chat for new patterns.
5. Profile picture upload (last Phase 2 step; may move to Phase 3).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15; this also removes the Gmail limit of about 500 recipients a day).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 6, 9, 10, 13, 15; the unseen unread badge; iOS untested for everything; the new log-in redirect untested on web.
- Accepted trade-offs: the owner-mail cooldown (one per address and kind per hour) is used up even when the send fails; any sign-up attempt that reaches Auth, even a failed one, can trigger the owner mail for an address that has a confirmed account; a failed resend during the unconfirmed log-in redirect is ignored (the verify-email screen has its own Resend button).
- A way to ask existing accounts to accept a changed Terms version (not built).

## Working notes (additions)
- Lint rule `react/no-unescaped-entities`: a plain apostrophe in JSX text fails lint; write `&apos;` in JSX text (a string or template literal in braces is fine). Prettier does not fix it.
- PowerShell variable names are NOT case sensitive: `$crlf` and `$CRLF` are the same variable. Use distinct names.
- Renz answers short, specific questions well, but answers a two-part question with one word ("yes"). Ask ONE fact per question, number them, and re-ask for the exact fact when he answers "yes". He sometimes types test values slightly differently than suggested (a different username or email): ask which exact value he used before recording it.
- A multi-edit guarded script (checks every needle first, one per file, keeps CRLF) worked well this session: file card into Downloads, then ONE PowerShell block with the script, `npx prettier --write` on the touched app files, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` and `git status`. After a deploy of a function, the app code and the function can be deployed in either order when the app tolerates the old answer.
- Hosted tests that need a cooldown reset use the dashboard SQL Editor: `delete from public.account_email_sends;` (only hashes, harmless).
- A Gmail "+" address of the owner's inbox works as a new test address for sign-up checks.
- Never ask for secrets. The Gmail app passwords and Supabase keys stay out of chat. Google shows an app password only once; if it is forgotten, create a new one.
