# CubeMeet handoff 17 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. The chat does NOT receive repository files automatically: uploaded files may arrive only in part, but they are on disk at `/mnt/user-data/uploads` even when they are not shown in the context, so LIST THAT FOLDER and read from it before asking Renz to paste anything. `CLAUDE.md` and `docs/handoffs/*` may be missing from the upload: ask for them with the command below.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes, the style of the in-app screens)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (its last sections, "Profile picture upload", "Account deletion design", "Decisions made in slice 4b" and "Profile and settings design", hold the newest decisions)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (sections 6.5, 14, 15 and 18 matter for Phase 2) when a step needs them
4. Handoffs 05 and 10 to 16 are HISTORY: their still-valid working notes are merged into `CLAUDE.md`. Read only the working notes below in addition.

If the files did not arrive, ask Renz to run this and paste the result:
`$files = @("CLAUDE.md", "docs\handoffs\handoff-17.md"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

Then ask for `git status` and `git log --oneline -8` as two separate commands before doing anything. Before any UI work, read ALL the design skills (see CLAUDE.md, section "UI work"): `frontend-design`, `impeccable` with `craft-floor`, `layout`, `typeset` and `operate` (plus `android.md` and `ios.md`), `design-system`, `brand`, `ui-ux-pro-max`. Their scripts cannot run, so apply the rules by hand.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC, Edge Functions). No custom API server, no paid hosting. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Docker Desktop for the local Supabase stack, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- `git log --oneline` should show, newest first: a0cfe45 (feat: avatars bucket, storage policies and avatar_path rules), 3050219 (docs: handoff 16 and status sync), 64e2a45 (docs: handoff 16), 7b1251e, e4de17c, 75c8f72. A docs commit for this handoff will sit on top of a0cfe45. The working tree was clean except for an untracked `a.out` in the repo root, which must never be committed. Stage files by NAME.
- LOCAL: the new migration `supabase/migrations/20261208090000_avatars.sql` is applied to the local stack and `npx supabase test db` passes: 7 files, 85 tests, including the new `supabase/tests/avatars.test.sql` (20 checks).
- HOSTED: UNCHANGED. Six migrations; the avatars migration is NOT pushed. Edge Functions `account-email` and `login` deployed in their handoff-14 versions; email confirmation ON with Gmail SMTP.
- App code: nothing for profile pictures is built yet. `npx tsc --noEmit` and `npx expo lint` were last clean after slice 4b and no app file has changed since. Types were not regenerated: the `avatar_path` column already existed in `src/types/database.types.ts`.

### Done in handoff 16 (profile picture upload, database part)
Owner decisions, answered one by one: (1) validation = bucket limits plus on-device resize, no Edge Function for now; (2) the `avatars` bucket is PUBLIC with random file names; (3) `profiles.avatar_path` becomes updatable through a column grant plus a check constraint, not a privileged function.

What the migration does (designed by Claude inside those decisions; the owner ran and committed it, no objection):
- Bucket `avatars`: public, `file_size_limit` 1048576 (1 MB), `allowed_mime_types` only `image/jpeg`.
- Storage policies on `storage.objects`, for `authenticated`, each limited to the folder named with the caller's own user id: insert, select and delete. NO update policy (every upload has a new random name). The select policy exists because Storage is believed to need it for deletes (not proven).
- `profiles`: `grant update (avatar_path)` to authenticated, and the check constraint `profiles_avatar_path_valid`: `avatar_path` is null or matches `<own id>/<8 to 64 chars of a-z, 0-9, dash>.jpg`.

Findings while testing:
- Storage has a trigger `storage.protect_delete()` that rejects direct SQL deletes on `storage.objects` unless the session setting `storage.allow_delete_query` is `true`. The Storage API sets it itself, so `supabase.storage.from("avatars").remove([...])` is fine. The tests set it with `set local`. Anything that deletes avatar files later (replace photo, account deletion) must go through the Storage API.
- A data-modifying `with ... delete ... returning` cannot sit inside `select is(...)` in a pgTAP test. Run the delete as its own statement and check the result afterwards.
- The bucket size limit and the JPEG-only rule are enforced by the Storage API, not by the database, so the pgTAP tests cannot prove them. They must be checked against a real upload (see next steps).

## Next steps, in order
1. HOSTED push of the avatars migration. First a dry run: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` (the first hosted CLI call often fails with `TransportError`: run it again). It must list exactly `20261208090000_avatars.sql`. Push only after Renz says go, then `npx supabase migration list --remote=nkajmynmcusknfmgwlgj` should show seven matching migrations. Never run `config push`.
2. HOSTED check of the Storage rules with a script in the temp folder (not in the repo; read `.env`, never print the key; the test account password only through `Read-Host -AsSecureString`, never in chat). Ask Renz which hosted test account to use. Checks: an upload of a small JPEG to the person's own folder works; an upload into another folder is refused; a file above 1 MB is refused; a PNG (or a wrong content type) is refused; an anon upload is refused; setting `avatar_path` to an own-folder path works and to another path is refused; deleting through the API works. Clean up afterwards and report one line per check.
3. App code, in small steps, each with its own question to Renz (NOT yet asked): `npx expo install expo-image-picker expo-image-manipulator` after reading their SDK 57 docs; pick from the library only or also the camera (recommendation: library only); 1:1 crop with `allowsEditing`; resize to about 512 px and re-encode as JPEG (this also drops GPS metadata: verify); a random file name (check `expo-crypto` `randomUUID` in the docs); the order upload, then update `avatar_path`, then delete the old file (best effort); `Avatar` shows the picture from the public URL instead of the initial; "Change photo" and "Remove photo" on Edit profile. This is a new UI pattern: read all design skills and show a mockup in chat first, then ask for approval with ONE tappable question.
4. Update the docs at the end of each step and write handoff 18 when asked.
5. Build of account deletion is LATER (one privileged function plus an Edge Function, per the design). Do not build it unless Renz asks. Note for that build: removing the avatar file must use the Storage API (service role), because of the delete trigger.
6. Optional hardening of `account-email` (warm timing check, `SMTP_FROM`; the angle brackets in `CubeMeet <address>` break through `npx.cmd`, so set it from a script with a single-quoted value or in the dashboard).

Before the app is shared: delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`; auth user AND leftover profile row for each), review the legal drafts against the built features (open item 13; the Privacy Policy must also describe profile pictures), buy a domain and move email to a domain-verified provider (open item 15).

## Still open
- The hosted `config diff` rule stands: NEVER run `config push` without reading the diff (17 differences, the SMTP block exists only on hosted).
- Open items 9, 10, 13, 15 (open item 6 is designed, not built); the unseen unread badge; iOS untested for everything; web untested for the new screens and for the unconfirmed log-in redirect.
- Not decided: whether older screens (help rows, auth screens, outlined secondary button) should be softened to match the new tonal style.
- Security notification emails and "sign out other sessions after a reset" are deferred (handoff 15 decision) but PRD section 15 lists them: revisit before the public release.
- The save button on Edit profile is below the fields, not pinned: if the keyboard covers the bio field on Android, match how `sign-up.tsx` handles the keyboard.
- Settings checks and "Try again" on the Profile tab were reported as "all worked" without per-check detail.
- Accepted trade-offs from earlier handoffs (owner-mail cooldown, failed resend during the unconfirmed log-in redirect) and a way to ask existing accounts to accept a changed Terms version (not built).

## Working notes (additions)
- Renz cares how the app looks. When he questions a design, answer his actual question honestly first (do not overclaim), then show a revised mockup in chat and, for a style choice, a side-by-side comparison. Ask for approval with ONE tappable question at a time. Proposals written into docs are YOUR proposals until he approves them: ask him explicitly, then record the approval. When he asks for the pros and cons of the options, explain each one honestly, give a recommendation, then ask again.
- Renz answers "all worked" without per-check details. When a result matters, ask for one line per check and say which checks matter most. In this session he pasted full command output every time it was requested, which worked well.
- PowerShell pasted into the console runs line by line: NEVER give a multi-line `if` / `elseif` / `else` (the `elseif` line fails on its own). Give such a step as ONE line with semicolons, or as a `.ps1` file.
- Delivery that worked: file cards into Downloads, then a guarded move (print `MISSING` and do nothing if a file is absent, `ALREADY EXISTS` for new files), then the tests; a replacement of an uncommitted file can use `Move-Item -Force`. Edits to existing docs are a guarded `.ps1` run with `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path` (every needle must occur once, all-or-nothing per file, keeps CRLF, UTF-8 without BOM, prints OK or SKIPPED). A file with the same name as one already in Downloads arrives as `name (1)`, so name cards uniquely (for example `-v2`).
- Commit docs steps one at a time: if two docs steps land in the same two files before a commit, the diff mixes them.
- Lint rules: `react/no-unescaped-entities` (write `&apos;` for an apostrophe in JSX text), `react-hooks/set-state-in-effect` (set state only inside a promise callback or timer), `react-hooks/exhaustive-deps` (warning).
- PowerShell variable names are NOT case sensitive. Ask ONE fact per question and number them. Never ask for secrets. Check the current Supabase and Expo docs before writing an auth, Storage or picker call.
- pgTAP and Storage: see the findings above (delete switch, no data-modifying `with` inside `select is(...)`).
- Hosted tests that need a cooldown reset use the dashboard SQL Editor: `delete from public.account_email_sends;`. A Gmail "+" address of the owner's inbox works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again.
