# CubeMeet handoff 19 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. Uploaded files usually contain only the docs, NOT the app source. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For app source, ask him to run a clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## First, read in this order
1. `CLAUDE.md` (permanent rules, how Renz wants to be guided, PowerShell notes, screen style)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (the last sections on profile pictures are the newest)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, `docs/PRD.md` when a step needs them
4. Older handoffs are history. Their still-valid notes are in `CLAUDE.md` and below.

Then ask for `git status` and `git log --oneline -8` as two separate commands. Before any UI work, read ALL the design skills named in `CLAUDE.md`, section "UI work", and tell Renz which were used.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Project folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- `git log` should show, newest first: the handoff 19 docs commit, "feat: avatar badge and menu on Edit profile", "docs: profile picture build notes", "feat: show the profile picture in the avatar", 86fa808 (feat: avatar upload helper), "docs: sync notes after handoff 18", 6dfaa74 (docs: handoff 18). The tree should be clean except the untracked `a.out`, which must never be committed. Stage files by NAME.
- Profile pictures are BUILT: `src/features/auth/avatar-api.ts` (pick, centre crop, 512 px JPEG, upload with `cacheControl` 60, update `avatar_path`, delete the old file, remove), `src/lib/read-bytes.ts` and `read-bytes.native.ts`, `src/features/auth/avatar-editor.tsx` (pencil badge and inline menu), `src/components/ui/avatar.tsx` (prop `path`).
- New packages: `expo-image-picker`, `expo-image-manipulator`, `expo-crypto`, `expo-file-system`. `app.json` turns off the camera and microphone permissions (takes effect only in a real build).
- Android: all seven checks of the badge and menu passed (reported together as "all good"): badge position, library and square crop, spinner with Save changes dimmed, picture on Edit profile and Profile, menu open and close, replace and remove, offline error with nothing changed.
- `npx tsc --noEmit` and `npx expo lint` clean. No database change. Local database tests were last run before this work (7 files, 85 tests).

## Next steps, in order
1. Check the uploaded file itself: does it still carry EXIF or GPS data (use a real photo that has GPS), is it 512 by 512, and is it under 1 MB? Do NOT claim metadata is removed until checked. The pictures are public by URL, so this matters before the app is shared.
2. Check in the Supabase dashboard (Storage, `avatars`) that a user folder holds only the current picture after replacing, and nothing after removing. The app deletes old files on a best-effort basis and this was not looked at.
3. Check the picture flow on web (no crop screen there, the app crops the centre; also check that the file dialog opens).
4. Update the Privacy Policy draft: pictures are public by URL, kept until replaced, removed or the account is deleted, and may stay in caches briefly. Ask Renz whether this needs a new `LEGAL_VERSION`.
5. Then Phase 2 is complete. Start Phase 3 (Communities) with a short plan and database changes for approval.

## Awaiting verification
- EXIF and GPS removal, output size, and old-file deletion in Storage (steps 1 and 2).
- Web and iOS for the picture flow. iOS is untested for everything. Web is also untested for Profile, Edit profile, Settings and the unconfirmed log-in redirect.
- How long a removed picture stays loadable with the 1 minute cache setting (not measured).
- Password reset: the approved design says the person stays signed in and lands on the tabs, but Renz reported landing on the log-in screen. Whether he was signed in there is unknown. Asked three times without an answer: test it rather than only asking.

## Still open
- Open items 1 to 5, 7 and 8 (later phases), and 9, 10, 13, 15. Open item 6 is designed, not built. The unread badge has not been seen.
- Not decided: whether older screens should be softened to the tonal style.
- Security notification emails and sign-out of other sessions after a reset are deferred, but PRD section 15 lists them: revisit before release.
- The Save button on Edit profile is not pinned: check that the keyboard does not cover the bio field on Android.
- Accepted trade-offs from earlier handoffs, and no way yet to ask existing accounts to accept a changed Terms version.
- Optional `account-email` hardening (warm timing check, `SMTP_FROM`; set it from a script with a single-quoted value or in the dashboard).
- Account deletion is designed only. When built, remove the avatar file through the Storage API with the service role.

## Before the app is shared
Delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`): auth user, leftover profile row AND any files in their `avatars` folder (deleting a user does not remove them). Review the legal drafts against the built features, buy a domain and move email to a domain-verified provider.

## Working notes
- Renz cares how the app looks. For a new pattern, show a mockup and ask for approval with one tappable question. Your proposals are not decisions until he approves them.
- Ask one fact per question and number them. He answers "all good" or "all yes": give numbered checks and say which matter most.
- Give commands only in code blocks and say where to run them. He once pasted terminal output back into PowerShell (harmless errors).
- He questioned the `Co-Authored-By` and `Claude-Session` commit trailers. Give plain `git commit -m` commands.
- Delivery that works: file cards into Downloads, a guarded one-line move, guarded `.ps1` for edits (`powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`), then checks, then `git status`, then commit. Use unique file names.
- Never give a multi-line `if` / `else` to paste. PowerShell variable names are not case sensitive.
- Lint: `react/no-unescaped-entities`, `react-hooks/set-state-in-effect`, `react-hooks/exhaustive-deps`.
- You can type-check new files before sending them: install the same package versions in a temporary folder with small stand-ins for project files.
- WebFetch only opens addresses that a search result or Renz gave: search first.
- Never ask for secrets. Check current Supabase and Expo docs before writing an auth, Storage or picker call.
- pgTAP and Storage: direct SQL deletes on `storage.objects` need `storage.allow_delete_query = 'true'`; a data-modifying `with ... delete ... returning` cannot sit inside `select is(...)`.
- Hosted check scripts: PowerShell with .NET `HttpClient`, hidden `Read-Host -AsSecureString` password prompt, one PASS or FAIL line per check, cleanup at the end, and a fresh query string or a listing so a cache cannot fool the check.
- Hosted cooldown reset (dashboard SQL Editor): `delete from public.account_email_sends;`. A Gmail "+" address works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again. Never `config push` without reading `config diff`.
