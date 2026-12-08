# CubeMeet handoff 11 (7 Dec 2026)

> Historical handoff. The still-valid working notes are merged into CLAUDE.md; the current state is in the newest handoff and in docs/IMPLEMENTATION_STATUS.md.

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (every session so far, some of `PRD.md`, `DECISIONS_AND_OPEN_ITEMS.md`, `CLAUDE.md` and `handoff-05.md` were missing at first), so check what you actually have, and ask Renz to paste the rest.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made at handoff 11", "Decisions made at handoff 10" and "Decisions made at the SMTP step", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md` ("How Renz wants to work", "Environment notes and known issues") and the "Working notes" of `docs/handoffs/handoff-10.md`: both still apply unchanged. The working notes below only add to them.

Ask Renz at the start to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-10.md", "docs\handoffs\handoff-11.md", "docs\DECISIONS_AND_OPEN_ITEMS.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## The decision that changed (owner-approved, do not re-ask)
Sign-up with an already registered email follows the OWASP pattern, which REPLACES the handoff 10 "option B" idea of fixing only the screen wording:
- Everyone sees the same "check your email" (verify-email) screen, whether or not the email has an account. The screen never says which case it is.
- A NEW person gets the confirmation code from Supabase Auth as before.
- The EXISTING account owner gets one email from our own Edge Function `account-email`: "Someone tried to sign up with your CubeMeet email", with their username and how to log in or reset the password. At most one such email per address per hour.
- The verify-email wording from option B (commit 5b58fb5, "verify-email wording for an address that may already have an account") is already committed. I never saw that file: read `src/app/(auth)/verify-email.tsx` before changing it, and check whether the "Already have an account? Log in" link was built.

## State at handoff
- Commits this session (newest first): b55918a (account_for_email lookup), 7ccc1cb (cooldown table and claim function), 5b58fb5 (verify-email wording), c93b72c (docs: handoff 10). The handoff commit comes after them, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root (never commit it). If Renz did not commit the last step, expect uncommitted `supabase/config.jsonc` (new `account-email` entry under functions: `enabled`, `verify_jwt` false, `import_map`, `entrypoint`), the untracked folder `supabase/functions/account-email/` (`deno.json`, `index.ts`), and these docs. Stage files by NAME.
- Local stack is probably RUNNING (`npx supabase stop` when not testing). Local `npx supabase test db`: 6 files, 65 tests, all PASS (includes `account_email_cooldown.test.sql`, 17 tests, and `account_for_email.test.sql`, 8 tests).
- HOSTED: the two new migrations `20261207090000_account_email_cooldown.sql` and `20261207100000_account_for_email.sql` were PUSHED this session (hosted now has six migrations; confirm with `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`). The hosted project shows "healthy". The first hosted CLI call often fails with `TransportError`; rerun it (it failed three times in a row once and then worked).
- The `account-email` function is NOT deployed and NOT called by the app. `grep` of `src` for "account-email" found nothing.

### What the pieces do
- `account_email_sends` table (`email_hash` SHA-256 of the lowercase address, `kind` in `signup_existing` or `forgot_username`, `sent_at`): RLS on, no grants to anyone. `claim_account_email(p_email_hash, p_kind)` returns true and records the time if no email of that kind went to that address in the last hour, else false. Only `service_role` can run it.
- `account_for_email(p_email)` returns the username of a CONFIRMED, non-deleted account for that email, else null. Only `service_role` can run it.
- `supabase/functions/account-email/index.ts`: uses `withSupabase({ auth: "publishable" })` from `@supabase/server` like the login function; POST `{ email }`; validates; looks up the account; claims the cooldown; sends through nodemailer 10.6.1 (exists, published 20 Nov 2026; latest was 10.6.4) in `EdgeRuntime.waitUntil`; ALWAYS answers `{ ok: true }` after at least 600 ms; never logs the address; bad body gives 400, wrong method 405. Secrets it reads: `SMTP_USER`, `SMTP_PASS` (both required), `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default 465), `SMTP_SECURE` (default true for 465), `SMTP_FROM` (default `SMTP_USER`). The email text now tells the owner to tap "Need help logging in?" on the log-in screen (that is the real label; wording fixed with a guarded script this session).

## Next steps, in order
1. Commit what exists (stage by name): `supabase/config.jsonc`, `supabase/functions/account-email/`, the docs, `docs/handoffs/handoff-11.md`. Message suggestion: "feat: account-email Edge Function (not deployed yet)".
2. Deploy and test `account-email` on HOSTED (a local test does not prove the port rule, see the risk below):
   - Secrets: Renz types the Gmail app password himself into a `Read-Host -AsSecureString` prompt in a script (never in chat, never in the repo). Set `SMTP_USER` (`cubemeet.app.official@gmail.com`), `SMTP_PASS`, and probably `SMTP_FROM`. Verify the CLI v3 syntax first (`npx supabase secrets set --help`, hosted needs `--remote=...`). Do not print the secret.
   - Deploy: verify the CLI v3 command (`npx supabase functions deploy --help`); the login function was deployed earlier, so Renz may remember how.
   - Test with two calls (publishable key from `.env` in the `apikey` header, run from the temp folder, not committed): one with the email of a CONFIRMED hosted test account (ask Renz which; his own address), one with an unknown address. Both must answer 200 `{ok:true}` with similar timing; only the first must send a mail; a second call within the hour must send nothing. Look at the function logs in the dashboard if no mail arrives.
   - RISK: Edge Functions cannot open SMTP ports 25 and 587 (stated on Brevo's Supabase integration page, a third-party source; confirm in the official Supabase docs). The code uses 465 with `secure`. A different source says some Deno hosts also block 465. If 465 fails, the fallback is an HTTPS email API (Brevo has a free tier, 300 emails a day, a single verified sender without a domain; Resend needs a domain). That means replacing nodemailer by a `fetch` call and a secret API key.
3. Wire the sign-up screen: after EVERY `supabase.auth.signUp` attempt that did not fail on a device-side check, call the function with the email, ignore its result and any error, and do not change what the screen does or says (same verify-email screen). Read `src/app/(auth)/sign-up.tsx` and `src/features/auth/sign-up-api.ts` first (ask Renz to paste them). Test on web and Android: a new sign-up (code arrives, no extra mail), and a sign-up with an address that has a confirmed account (the owner gets the new mail, the screen looks identical). Keep a lost connection from changing the flow.
4. Ask Renz for the unreported one-line facts, as SEPARATE short questions (a plain "all good" hid details before): where the app lands after a successful password reset; the result of Resend on verify-email; the message of a log-in with an unconfirmed account; what Mailpit showed for the local templates; the username of the third hosted test account.
5. Forgot-username (same Edge Function approach, same cooldown table with `kind` `forgot_username`, same SMTP path decision as step 2): a function that gives the SAME answer and timing whether or not the email exists and emails the username only if a confirmed, non-deleted account exists; replaces the stub `src/app/(auth)/forgot-username.tsx`. Reuse `account_for_email` and `claim_account_email`.
6. Decide whether a password reset should sign out other sessions, and check the `password_changed` notification (commented block `auth.email.notification.password_changed` in `supabase/config.jsonc`; check the hosted dashboard).
7. Profile and settings screens (display name 1 to 40, bio 300, sign out other sessions, Terms and Privacy links on the signed-in profile, account deletion design only), then profile picture upload (last Phase 2 step; may move to Phase 3).

Before the app is shared: delete the three hosted test accounts (`testcuber0801`, `signup_check_1`, one more; auth user AND leftover profile row), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15; this also removes the Gmail limit of about 500 recipients a day and the SMTP port question).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 6, 9, 10, 13, 14 (stays open until step 4 facts are known), 15; the unseen unread badge; iOS untested for everything.
- A way to ask existing accounts to accept a changed Terms version (not built).
- A person who signed up but never confirmed gets "email not confirmed" at log-in; later, send them to verify-email.

## Working notes (additions)
- Renz answers short, specific questions well and tends to paste outputs without the follow-up facts: ask for exact one-line facts, numbered.
- He pasted `git diff --stat` after a scripted edit that touched an untracked file, so the diff did not show it: use `git status` as well when files are untracked.
- Delivery pattern from handoff 10 still applies (file card into Downloads, then one PowerShell block, guarded `.ps1` for edits, `$dl = Join-Path $env:USERPROFILE "Downloads"`).
- Never ask for secrets. The Gmail app password and Supabase keys stay out of chat.
