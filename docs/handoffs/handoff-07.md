# CubeMeet handoff 07 (7 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made after handoff 06" and "Open items added after handoff 05", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern, local database workflow, how to regenerate types), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md`: its sections "How Renz wants to work" and "Environment notes and known issues" still apply unchanged. The additions under "Working notes from handoff 07" below apply too.

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 23ac0e6 (docs). The handoff commit comes after it, so `git log` should show a newer commit on top. Sign-up screen code is 7880453, regenerated types f67a0c2.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- The local Supabase stack may still be running. Stop it with `npx supabase stop` when not testing migrations. The Expo dev server may still be running too.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress.

### Done since handoff 06
- Types regenerated (f67a0c2) and `username_available` pushed to HOSTED: dry run, real push, `migration list --remote` shows four matching migrations. Hosted check with a temp-folder script (POST `/rest/v1/rpc/username_available`, `apikey` header only): free name true; `testcuber0801` false (also in upper case); too short false; invalid characters false.
- Sign-up screen (7880453): `src/app/(auth)/sign-up.tsx`, logic in `src/features/auth/sign-up-api.ts` (device checks mirroring the database, `username_available` call, `supabase.auth.signUp` with `username`, `display_name`, `terms_version` `draft-1`, error mapping), new shared `CheckboxField` (`src/components/ui/checkbox-field.tsx`), `TextField` extended with `success` and `hint` props, new `success` token (`#17803D`) in `tailwind.config.js`, TEMPORARY stubs `src/app/legal/terms.tsx` and `privacy.tsx`. The username is checked while typing (400 ms pause, a newer keystroke cancels the older check). With email confirmation on, the screen shows a TEMPORARY "Check your email" panel until the verify-email screen exists.
- Checked on web: every error state, the checkbox, the Terms and Privacy links and Back, and a real hosted sign-up (signed in, back on the tabs). `tsc`, `expo lint` and Prettier pass.
- Docs updated (c93ef3a, 23ac0e6).

### Awaiting verification
- Sign-up on Android and iOS is untested. The emulator is probably still signed in as `testcuber0801`, and there is no sign out yet, so the Profile tab shows no Create account button: clear the Expo Go storage first (Settings, Apps, Expo Go, Storage, Clear storage), or test on web in a private window.
- Sign-up with an EXISTING email on hosted (confirmation is off): expected 422 `user_already_exists` and the message "An account with this email already exists. Log in instead." under the email field. Not tested yet. Use `signupcheck1@example.com`, which exists.
- The weak-password server message, 429 and lost-connection paths have not been triggered.
- With email confirmation on, sign-up behavior and messages must be re-checked (open item 14).
- The signed-in Profile tab still shows a placeholder. iOS untested. Web tabs at the top (open item 10). The unread badge on the bell has not been seen. The hosted password rules were set by hand in the dashboard.
- TWO hosted test accounts exist and must be deleted (auth user and leftover profile row) before the app is shared: `testcuber0801` and `signup_check_1`.

## Next steps, in order
1. Existing-email check on hosted: a temp-folder PowerShell script (not committed) that calls `POST {url}/auth/v1/signup` with only the `apikey` header and a body with `email`, `password` and `data` (`username`, `display_name`, `terms_version`), expecting 422 `user_already_exists`. Ask for the password with `Read-Host -AsSecureString`, never in the transcript. Then a quick Android check of the sign-up screen.
2. Verify-email screen (replaces the temporary "Check your email" panel). Not in the PRD, ask when relevant: resend the confirmation email, and the confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
3. Forgot-password and forgot-username (replace the temporary stubs; forgot-username needs an Edge Function that gives the same message whether or not the email exists).
4. Legal screens (replace the `/legal/terms` and `/legal/privacy` stubs: plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab. Decide the real `terms_version` rule (open item 13).
5. Free-tier SMTP provider, then email confirmation ON on hosted before sharing the app (re-check sign-up messages, open item 14).
6. Profile and settings screens: the signed-in Profile tab, edit display name (1 to 40 characters) and bio (300), sign out with the current-session scope passed explicitly, sign out other sessions, and the account deletion design (design only; soft delete as recorded). Suggestion for Renz to decide: a minimal sign out could come earlier, because testing the visitor screens on a device currently needs a storage wipe.
7. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved (do not re-ask)
- Everything listed under "Decisions approved" in `docs/handoffs/handoff-05.md`, and everything in "Decisions made after handoff 05" and "Decisions made after handoff 06" in `docs/DECISIONS_AND_OPEN_ITEMS.md`: the sign-up design, the live username check, the `success` token, the temporary legal stubs, the error mapping, the temporary "Check your email" panel.
- Both test accounts stay for testing and are deleted (auth user and its profile row) before the app is shared.

## Open decisions and questions
- Open item 13 (the real `terms_version` rule) and 14 (sign-up with an existing email once confirmation is on).
- Open item 6, the ownership part of account deletion (needs Phase 3), and the account deletion function itself (privileged, soft delete, designed in step 6, built later).
- Not in the PRD, ask when relevant: resend the confirmation email, the confirmation redirect or deep link.
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.

## Working notes from handoff 07
- The chat cannot see the repository. To see files, give Renz a PowerShell command that copies them to the clipboard, for example `$files = @("src\app\(auth)\login.tsx"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`, and he pastes the result. Use `-LiteralPath` for paths with parentheses such as `(auth)`.
- Deliver code as files (updated copies in the outputs folder) PLUS one PowerShell block that moves each file from `$env:USERPROFILE\Downloads` to its repo path with `Move-Item -Force -LiteralPath ... -Destination ...`, then runs `npx prettier --write` on those files, `npx tsc --noEmit` and `npx expo lint`. Ask him to paste the output. After new routes or token changes, restart `npx expo start -c` before `tsc`.
- For edits to a file that was not shown, use a script that stops unless the old text is found exactly once (as done for `tailwind.config.js`). Check the line endings of Windows files before and after editing (docs are CRLF): a lone CR makes a messy diff.
- `npx expo lint` enforces `react-hooks/set-state-in-effect`: do not call a state setter directly in an effect body. Store the result in a callback and derive the rest while rendering.
- The first hosted CLI call can fail with `TransportError`; running the same command again worked. `npx supabase status` prints the local keys: ask Renz not to paste its output (they are local-only, but the habit matters).
- The design skills in this environment cannot run their scripts: read each `SKILL.md` and the impeccable references (`craft-floor.md`, `layout.md`, `typeset.md`, `operate.md`) and apply the rules by hand, and tell Renz which were used. Mockups go in chat first, and he approves before code. Renz answers short tappable questions well.
- Keep replies short and numbered when asking for several outputs.
