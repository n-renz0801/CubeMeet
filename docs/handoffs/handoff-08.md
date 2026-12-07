# CubeMeet handoff 08 (7 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Decisions made after handoff 07", "Decisions made after handoff 06" and "Open items added after handoff 05", hold the newest findings)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (table security pattern, local database workflow, how to regenerate types), `docs/RECOVERY.md`, and `docs/PRD.md` (sections 14, 15 and 18 matter for Phase 2) when a step needs them
4. `docs/handoffs/handoff-05.md`: its sections "How Renz wants to work" and "Environment notes and known issues" still apply unchanged. The working notes in `docs/handoffs/handoff-07.md` and the additions under "Working notes from handoff 08" below apply too.

The chat does NOT receive repository files automatically. In the last session CLAUDE.md and handoff-05 had to be pasted. Ask Renz at the start to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-05.md", "docs\handoffs\handoff-07.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything. Before any UI work, read the design skills (see handoff-05 "How Renz wants to work").

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 16ce393 (docs). The handoff commit comes after it, so `git log` should show a newer commit on top. Password checklist code is 403ec96, sign-up screen code is 7880453, regenerated types f67a0c2.
- The working tree should be clean apart from an untracked `a.out` in the repo root. It is not part of our work and must not be committed.
- The local Supabase stack may still be running (stop it with `npx supabase stop` when not testing migrations). The Expo dev server may still be running too.
- Phase 0 and Phase 1 are done. Phase 2 (Authentication and profiles) is in progress.

### Done since handoff 07
- Existing-email sign-up on hosted verified with a temp-folder script (not committed): HTTP 422 `user_already_exists`, which the sign-up screen maps to "An account with this email already exists. Log in instead." No account was created.
- Sign-up screen checked on Android by Renz: layout with the keyboard, the username states (format error, taken name, free name), the eye toggle, Terms and Privacy stubs with Back keeping the typed input, and the unticked-checkbox error. All fine.
- Password rules are now a live checklist (commit 403ec96): `src/components/ui/rule-checklist.tsx`, one list `PASSWORD_RULES` in `src/features/auth/sign-up-api.ts` used by both the checklist and `validatePassword`. Unmet rule: outline circle, gray text. Met rule: green check, green text. When all four are met, the checklist and its title are replaced by one green line "Password meets all requirements" and the field border turns green. Checked by Renz ("all good"). The wording is treated as approved.
- Docs updated (16ce393).

### Awaiting verification
- Sign-up on iOS is untested. The emulator may still be signed in as `testcuber0801` and there is no sign out yet, so the Profile tab shows no Create account button: clear the Expo Go storage first (Settings, Apps, Expo Go, Storage, Clear storage), or test on web in a private window.
- The weak-password server message, the 429 message and the lost-connection message of sign-up have not been triggered.
- With email confirmation on, sign-up behavior and messages must be re-checked (open item 14).
- The signed-in Profile tab still shows a placeholder. iOS untested. Web tabs at the top (open item 10). The unread badge on the bell has not been seen. The hosted password rules were set by hand in the dashboard.
- `PASSWORD_HINT` in `sign-up-api.ts` is now unused but still exported. Remove it in a later small commit.
- TWO hosted test accounts exist and must be deleted (auth user and leftover profile row) before the app is shared: `testcuber0801` and `signup_check_1`.

## Approved but not yet built (do this FIRST, before step 0)
Password field redesign on the sign-up screen. Renz saw the current version (screenshot: red sentence, title, four stacked rows, about 7 lines of text under one field) and called it messy. A text mockup was approved on 7 Dec 2026. Nothing is coded yet. Renz approved it with "approve", so the always-visible option (my recommendation) counts as approved too.
- Remove the long red weak-password sentence for a device-side failure. The checklist already says what is missing.
- Remove the "Your password needs" title (the `title` prop of `RuleChecklist`).
- Lay the four rules out in 2 columns with short labels: row 1 "8+ characters" and "Uppercase letter", row 2 "Lowercase letter" and "Number". Always visible, no layout jump on focus.
- Unmet rule while typing: gray outline circle and gray text. Met rule: green check, green text, medium weight.
- After a FAILED SUBMIT with a non-empty weak password: no red sentence; the field border turns red and each unmet rule turns red with an alert icon (icon shape changes, so color is never the only signal). Met rules stay green. Needs a small state such as `passwordSubmitFailed`, cleared when the person types.
- Empty password on submit: the only red line is the short "Enter a password." and the grid stays gray.
- All four rules met: unchanged, the grid is replaced by one green line "Password meets all requirements" with a green border.
- The server `weak_password` message stays as the red line under the field (it can only appear when the device rules passed, so it duplicates nothing).
- Screen readers: each row is still read as "met" or "not met". Check that the two columns fall back to one column at large text sizes.
- Likely files: `src/components/ui/rule-checklist.tsx` (grid, failed state, no title), `src/features/auth/sign-up-api.ts` (shorter `PASSWORD_RULES` labels; `validatePassword` should return only "Enter a password." for empty and nothing sentence-like for a weak one), `src/app/(auth)/sign-up.tsx`. Ask Renz to paste them first, because the repo is not visible to the chat. Read the design skills before coding and tell Renz which were used. While there, remove the unused `PASSWORD_HINT` export.

## Next steps, in order
0. ONE open choice for Renz (asked at the end of the last session, not answered because he asked for the handoff): a minimal sign out BEFORE the verify-email screen, or verify-email first. Recommendation: sign out first, because testing the visitor screens on a device currently needs a storage wipe. If Renz says "go with your recommendation" or "sign out", do step 0a. If he says verify-email, skip to step 1.
   0a. Minimal sign out: a signed-in view on the Profile tab (display name and username from the profiles table, a Log out button) that signs out with the current-session scope passed explicitly (`supabase.auth.signOut({ scope: "local" })`), never the default. Ask for `src/app/(tabs)/profile.tsx` and `src/features/auth/auth-provider.tsx` first. Show a mockup in chat and read the design skills before any code. Full profile editing stays in step 5.
1. Verify-email screen (replaces the temporary "Check your email" panel in `sign-up.tsx`). Not in the PRD, ask when relevant: resend the confirmation email, and the confirmation redirect or deep link (local `site_url` is `http://127.0.0.1:3000`).
2. Forgot-password and forgot-username (replace the temporary stubs; forgot-username needs an Edge Function that gives the same message whether or not the email exists).
3. Legal screens (replace the `/legal/terms` and `/legal/privacy` stubs: plain-language drafts marked as drafts and not legal advice, reviewed by Renz before public release), then add the Terms and Privacy links to the signed-out Profile tab. Decide the real `terms_version` rule (open item 13).
4. Free-tier SMTP provider, then email confirmation ON on hosted before sharing the app (re-check sign-up messages, open item 14).
5. Profile and settings screens: edit display name (1 to 40 characters) and bio (300), sign out other sessions, and the account deletion design (design only; soft delete as recorded).
6. Profile picture upload with the avatars bucket (last Phase 2 step; may move to the start of Phase 3).

## Decisions approved (do not re-ask)
- Everything listed under "Decisions approved" in `docs/handoffs/handoff-05.md`, and everything in "Decisions made after handoff 05", "Decisions made after handoff 06" and "Decisions made after handoff 07" in `docs/DECISIONS_AND_OPEN_ITEMS.md`: the sign-up design, the live username check, the `success` token, the temporary legal stubs, the error mapping, the temporary "Check your email" panel, the password checklist and its collapse to "Password meets all requirements".
- Both test accounts stay for testing and are deleted (auth user and its profile row) before the app is shared.

## Open decisions and questions
- The sign out first or verify-email first choice (step 0).
- Open item 13 (the real `terms_version` rule) and 14 (sign-up with an existing email once confirmation is on).
- Open item 6, the ownership part of account deletion (needs Phase 3), and the account deletion function itself (privileged, soft delete, designed in step 5, built later).
- Not in the PRD, ask when relevant: resend the confirmation email, the confirmation redirect or deep link.
- Existing open items 9 (orange contrast) and 10 (web tab position), the unseen unread badge, and iOS testing.

## Working notes from handoff 08
- Everything under "Working notes from handoff 07" in handoff-07.md still applies (clipboard command to see files, files plus one PowerShell block, lint rule about state setters in effects, hosted CLI TransportError, design skills cannot run their scripts).
- A multi-line script PASTED into the PowerShell console does NOT stop after a `throw`: the following lines keep running. Any script with guards must be saved to a temp file and run with `powershell -NoProfile -ExecutionPolicy Bypass -File $path -RepoPath (Get-Location).Path`. This caused a duplicate edit in the last session.
- Prettier re-indents JSX, so a multi-line exact-match edit can fail. Match lines by their TRIMMED text instead, check the number of matches before changing anything, and apply insertions from the bottom of the file upwards. Run `npx prettier --write` after every scripted edit.
- Doc edits: the docs are CRLF. Load the file, remember whether it contains CRLF, edit with LF, and write it back with the same endings. Then `git diff --stat` should show only the added lines.
- Renz tests quickly and answers briefly ("all good"). He sometimes commits before reporting the visual checks. He gives UI feedback directly (for example the password checklist); for any new visual element, show a small text mockup in chat first and state which design rules apply.