# CubeMeet handoff 13 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part (in every session so far some of `PRD.md`, `DECISIONS_AND_OPEN_ITEMS.md`, `CLAUDE.md` and the old handoffs were missing from the visible context at first; in the last session the docs files were on disk at `/mnt/user-data/uploads` although not shown in the context, so LIST THAT FOLDER and read from it before asking Renz to paste anything). `CLAUDE.md` and `docs/handoffs/*` may be missing from the upload: ask for them with the command below.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made at handoff 13", "Decisions made at handoff 12", "Decisions made at handoff 11" and "Decisions made at handoff 10", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md` ("How Renz wants to work", "Environment notes and known issues") and the "Working notes" of `docs/handoffs/handoff-10.md`, `handoff-11.md` and `handoff-12.md`: all still apply unchanged. The working notes below only add to them.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-10.md", "docs\handoffs\handoff-11.md", "docs\handoffs\handoff-12.md", "docs\handoffs\handoff-13.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see handoff-05 "How Renz wants to work"). In the last session all of them were read (`frontend-design`, `impeccable` with `craft-floor`, `layout`, `typeset` and `operate`, `design-system`, `brand`, `ui-ux-pro-max`); their scripts cannot run, so apply the rules by hand.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Commits this session (newest first): 0e551eb (forgot-username screen and username email in account-email), a7962b9 (docs: record handoff 12 findings), then handoff 12's own commit. The handoff 13 commit comes after them, so `git log` should show a newer commit on top.
- The working tree should be clean apart from an untracked `a.out` in the repo root (never commit it). If Renz did not commit the docs step, expect uncommitted `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` and `docs/handoffs/handoff-13.md`. Stage files by NAME.
- `tsc`, `expo lint` and Prettier were clean after the last code change. Local `npx supabase test db`: 6 files, 65 tests PASS (no database change this session). The local stack may be running (`npx supabase stop` when not testing).
- HOSTED: six migrations. The Edge Function `account-email` is deployed in its OLD version (sign-up owner email only), with secrets `SMTP_USER` and `SMTP_PASS` set and no `SMTP_FROM`. The NEW version (field `kind`, second email "Your CubeMeet username") is committed but NOT DEPLOYED.
- The first hosted CLI call often fails with `TransportError`; run the same command again.

### Done this session
- Docs of handoff 12 recorded (a7962b9). Owner-reported facts: after a successful password reset the app lands on the log-in screen; Resend sends a new code; the local confirmation template in Mailpit shows the code with the right subject; the owner email from the hosted test arrived in the Inbox.
- Android check of the sign-up wiring PASSED: signing up with an address that has a confirmed account shows the same "check your email" screen as a new address, and the owner email arrived in the Inbox. iOS untested. (Not yet written into the docs: add it with the next docs step.)
- Forgot-username built (0e551eb): `supabase/functions/account-email/index.ts` now accepts an optional `kind` (`signup_existing` default, or `forgot_username`; anything else gives 400), uses `kind` for the cooldown (`claim_account_email`) and builds the second email (subject "Your CubeMeet username", text names the username and says to tap "Need help logging in?" if the password is also forgotten). New `src/features/auth/forgot-username-api.ts` (`requestUsernameEmail`, `REQUEST_USERNAME_FAILURE_MESSAGES`; only `FunctionsFetchError` becomes a network message, any other error a server message). New screen `src/app/(auth)/forgot-username.tsx` replaces the stub: form (Email, "Send username"), then an in-place confirmation "If an account uses [email], we've sent its username to that address." plus "It can take a few minutes, so check your spam folder too. We send at most one email an hour.", a "Back to log in" button (`router.replace("/login")`) and a "Use a different email" link. Same message for every address. NOT yet run on any device and the function change is NOT deployed.

## Next steps, in order
1. Commit the docs of this handoff if not yet committed.
2. Deploy the new function to hosted. From the CLI help: `npx supabase functions deploy account-email --no-verify-jwt` (remote only, uses the linked project; it may ask for confirmation; rerun after a `TransportError`). The secrets stay as they are. DO NOT open the forgot-username screen before the deploy: the old function ignores `kind` and would send the wrong email.
3. Test on hosted with a script that reads `.env` into variables and never prints the key (run from the temp folder, not committed): (a) `kind` `forgot_username` with the address of a CONFIRMED test account: `{"ok":true}` and exactly one email "Your CubeMeet username" naming the username; (b) the same call again: no email; (c) an unknown address: `{"ok":true}`, no email; (d) a call WITHOUT `kind` for the confirmed address: still the "Someone tried to sign up" email (its cooldown is separate, so it may send even though (a) already did); (e) an invalid `kind`: 400. Ask Renz one fact per question: how many emails arrived, which subjects, Inbox or Spam.
4. Try the screen on web and Android: empty field, invalid email, a real send (the confirmation text, the email arrives), "Use a different email", "Back to log in", and a lost connection if easy (airplane mode: the network message). Ask one fact per question. Record the results in the docs.
5. Fix the outdated unconfirmed log-in message: the log-in screen says "Your email isn't confirmed yet. Open the confirmation link we sent you." but the app sends a 6-digit code. Plan: reword it, and ideally send such a person to the verify-email screen (the login function does not return their email address; decide how). Ask Renz to paste `src/features/auth/login-api.ts`, `src/app/(auth)/login.tsx` and `src/app/(auth)/verify-email.tsx` first.
6. Optional hardening of the function: a warm timing check (alternate a known and an unknown address, about 10 rounds, compare medians, as was done for the login function), and decide whether to set `SMTP_FROM` so the sender shows as "CubeMeet" (the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).
7. Decide whether a password reset should sign out other sessions, and check the `password_changed` notification (commented block `auth.email.notification.password_changed` in `supabase/config.jsonc`; check the hosted dashboard).
8. Profile and settings screens (display name 1 to 40, bio 300, sign out other sessions, Terms and Privacy links on the signed-in profile, account deletion design only), then profile picture upload (last Phase 2 step; may move to Phase 3).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13), buy a domain and move email to a domain-verified provider (open item 15; this also removes the Gmail limit of about 500 recipients a day).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 6, 9, 10, 13, 14 (all facts known; only the unconfirmed log-in message remains), 15; the unseen unread badge; iOS untested for everything.
- Accepted trade-offs: the owner-mail cooldown (one per address and kind per hour) is used up even when the send fails; any sign-up attempt that reaches Auth, even a failed one, can trigger the owner mail for an address that has a confirmed account.
- A way to ask existing accounts to accept a changed Terms version (not built).

## Working notes (additions)
- Lint rule `react/no-unescaped-entities`: a plain apostrophe in JSX text fails lint; write `&apos;` in JSX text (a string in braces is fine). Prettier does not fix it.
- PowerShell variable names are NOT case sensitive: in a script, `$crlf` and `$CRLF` are the same variable (this broke a docs script once). Use distinct names.
- Renz answers short, specific questions well and tends to answer a multi-part question with a single word. Ask ONE fact per question and number them; count the questions correctly before announcing a total.
- Delivery pattern still applies: file cards into Downloads, then ONE PowerShell block (`$dl = Join-Path $env:USERPROFILE "Downloads"`, `$root = (Get-Location).Path`, `Test-Path` on new destinations, `Move-Item -Force`), guarded `.ps1` for edits (checks every needle first, changes nothing unless each is found exactly once, keeps CRLF), then `npx prettier --write`, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` and `git status`. For a tiny edit, a short guarded one-liner in the chat is fine.
- Never ask for secrets. The Gmail app passwords and Supabase keys stay out of chat. Google shows an app password only once; if it is forgotten, create a new one.
