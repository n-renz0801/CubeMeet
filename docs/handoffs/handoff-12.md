# CubeMeet handoff 12 (7 Dec 2026)

> Historical handoff. The still-valid working notes are merged into CLAUDE.md; the current state is in the newest handoff and in docs/IMPLEMENTATION_STATUS.md.

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (in every session so far some of `PRD.md`, `DECISIONS_AND_OPEN_ITEMS.md`, `CLAUDE.md` and `handoff-05.md` were missing from the visible context at first). Check what you actually have. Uploaded files are also on disk at `/mnt/user-data/uploads`, so list that folder and read from it before asking Renz to paste anything.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made at handoff 12", "Decisions made at handoff 11" and "Decisions made at handoff 10", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md` ("How Renz wants to work", "Environment notes and known issues") and the "Working notes" of `docs/handoffs/handoff-10.md` and `docs/handoffs/handoff-11.md`: all still apply unchanged. The working notes below only add to them.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-10.md", "docs\handoffs\handoff-11.md", "docs\handoffs\handoff-12.md", "docs\DECISIONS_AND_OPEN_ITEMS.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Commits this session (newest first): 0e6b19f (sign-up tells the account owner), 99b1c9e (account-email Edge Function), b55918a, 7ccc1cb, 5b58fb5, c93b72c. The handoff commit comes after them, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root (never commit it). If Renz did not commit the docs step, expect uncommitted `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` and `docs/handoffs/handoff-12.md`. Stage files by NAME.
- Local stack may be running (`npx supabase stop` when not testing). Local `npx supabase test db`: 6 files, 65 tests, all PASS (not re-run after the migrations were pushed; no database change since).
- HOSTED: six migrations. The Edge Function `account-email` is DEPLOYED (`--no-verify-jwt`) and the secrets `SMTP_USER` (`cubemeet.app.official@gmail.com`) and `SMTP_PASS` (a NEW Google app password named for the Edge Function, separate from the one in the Supabase dashboard) are set. `SMTP_FROM` is not set, so the sender is the plain Gmail address with no display name.
- The first hosted CLI call often fails with `TransportError`; run the same command again (it happened for `secrets set` this session).

### Done this session
- SMTP port finding: the official Supabase limits page says outgoing ports 25 and 587 are blocked for Edge Functions and does not list 465; another Supabase example says 25, 465 and 587 are unsupported on Deno Deploy. Tested on hosted: Gmail port 465 WORKS from the deployed function (nodemailer stays; no HTTPS email API needed).
- Hosted test of `account-email`: three calls answered `{"ok":true}` (unknown address 4386 ms on the cold start, confirmed address 883 ms, the same address again 1479 ms); exactly ONE email arrived (for the confirmed address, text confirmed by Renz, it names the username); the repeat call within the hour sent nothing. Not reported: inbox or Spam. A warm timing comparison (alternated calls, known against unknown address) was NOT done.
- Sign-up wiring (commit 0e6b19f): `notifyAccountOwner(email)` in `src/features/auth/sign-up-api.ts`, called right after `supabase.auth.signUp` returns, for every outcome, never awaited, errors ignored. `sign-up.tsx` is unchanged. Checked on WEB only: a new address gets only the Supabase code mail; an existing confirmed address gets the verify-email screen, identical to the new case, and one owner mail. Android and iOS untested.

## Next steps, in order
1. Commit the docs of this handoff if not yet committed.
2. Ask Renz for the unreported one-line facts, as SEPARATE short questions (a plain "yes" or "all good" hid details before): where the app lands after a successful password reset; the result of Resend on verify-email; the message of a log-in with an unconfirmed account; what Mailpit showed for the local templates; whether the owner mail went to the inbox or Spam; the username of the web test account made this session (he answered "random words"; find it in the dashboard, Authentication, Users); whether `renz0801` is the third earlier test account; whether the cooldown rows were cleared (`delete from public.account_email_sends;`) before the sign-up test. Record the answers in the docs. Then try the sign-up wiring once on Android.
3. Optional hardening of the function: a warm timing check (alternate a known and an unknown address, about 10 rounds, compare medians, as was done for the login function), and decide whether to set `SMTP_FROM` so the sender shows as "CubeMeet" (the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).
4. Forgot-username: the same Edge Function approach and the same cooldown table (`kind` `forgot_username`). Recommended: extend `account-email` with an optional `kind` field (default `signup_existing`) and a second email text ("Your CubeMeet username"), instead of a second function. The screen `src/app/(auth)/forgot-username.tsx` (replaces the stub) shows the SAME message whether or not the email has an account, and calls the function without caring about the result. Reuse `account_for_email` and `claim_account_email`. Ask Renz to paste the stub and `help.tsx` first. UI work: read all design skills first.
5. Decide whether a password reset should sign out other sessions, and check the `password_changed` notification (commented block `auth.email.notification.password_changed` in `supabase/config.jsonc`; check the hosted dashboard).
6. Profile and settings screens (display name 1 to 40, bio 300, sign out other sessions, Terms and Privacy links on the signed-in profile, account deletion design only), then profile picture upload (last Phase 2 step; may move to Phase 3).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, the confirmation-check account, the web test account from this session, and `renz0801` if it is a test account; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15; this also removes the Gmail limit of about 500 recipients a day).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 6, 9, 10, 13, 14 (stays open until the step 2 facts are known), 15; the unseen unread badge; iOS untested for everything; Android untested for the sign-up wiring.
- Accepted trade-offs: the owner-mail cooldown (one per address per hour) is used up even when the send fails; any sign-up attempt that reaches Auth, even a failed one, can trigger the owner mail for an address that has a confirmed account.
- A way to ask existing accounts to accept a changed Terms version (not built).
- A person who signed up but never confirmed gets "email not confirmed" at log-in; later, send them to verify-email.

## Working notes (additions)
- Renz answers short, specific questions well and tends to answer a multi-part question with a single word. Ask ONE fact per question and number them.
- Delivery pattern still applies: file cards into Downloads, then ONE PowerShell block (`$dl = Join-Path $env:USERPROFILE "Downloads"`), guarded `.ps1` for edits (checks every needle first, changes nothing unless each is found exactly once, keeps CRLF), then `npx prettier --write`, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` and `git status`.
- Hosted function tests run from the repo folder with a script that reads `.env` into variables and never prints the key; the app password is typed only into a `Read-Host -AsSecureString` prompt.
- Never ask for secrets. The Gmail app passwords and Supabase keys stay out of chat. Google shows an app password only once; if it is forgotten, create a new one.
