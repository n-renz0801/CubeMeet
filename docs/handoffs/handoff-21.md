# CubeMeet handoff 21 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. Uploaded files usually contain only the docs, NOT the app source, and sometimes only some of the docs. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For app source, ask him to run a clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## First, read in this order
1. `CLAUDE.md` (permanent rules, how Renz wants to be guided, PowerShell notes, screen style)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (the last two sections are the newest: "Phase 3 decisions" and "Phase 3 database built")
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (the database security pattern is mandatory for every new table), `docs/RECOVERY.md`, and `docs/PRD.md` section 4 (Communities) and section 14 (profiles and social)
4. Older handoffs are history. Their still-valid notes are in `CLAUDE.md` and below.

Then ask for `git status` and `git log --oneline -8` as two separate commands. Before any UI work, read ALL the design skills named in `CLAUDE.md`, section "UI work", and tell Renz which were used.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Project folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- `git log` should show, newest first: the handoff 21 docs commit, 81865e3 (feat: communities and membership tables, functions and tests), 6a40317 (docs: Phase 3 decisions), 82b4d1f (docs: handoff 20), d9e85c7. The tree should be clean except the untracked `a.out`, which must never be committed. Stage files by NAME.
- Phase 2 is complete (accounts, profiles, profile pictures; Android and web checked, iOS untested).
- PHASE 3 DATABASE IS BUILT AND ON HOSTED (slices 3a and 3b). Local `npx supabase test db`: 8 files, 165 tests PASS. Hosted has eight migrations, all matching local (`migration list --remote` checked). A hosted script check (20 checks, as the test account) passed and left no data behind. Types are regenerated and `npx tsc --noEmit` is clean.
- NO community screens exist yet. The Communities tab is still a placeholder. Nothing in `src/` uses the new tables.

## Phase 3 decisions (all approved by the owner; full text in the decisions file)
- Order: community core in Phase 3. Invitations and ownership transfer (slice 3e) are built right after the Phase 4 notifications. No notifications table in Phase 3.
- Names: unique ignoring case; 3 to 50 characters after trimming; letters in any language, digits, spaces and `. , ' & - _ !`; runs of spaces collapse to one. Description optional, up to 300 characters.
- Any logged-in user sees the member list AND pending join requests (owner may change this later: one read policy). The owner also has a `member` row. Switching approval to open approves all pending requests at once.
- A tested account deletion helper exists (`release_user_communities`, service role only). Account deletion itself is still unbuilt.

## What the database gives the app (details and error codes are in the decisions file)
- Tables `communities` (id, owner_id, name, description, membership_type `open` or `approval`, avatar_path, created_at, updated_at) and `community_members` (community_id, user_id, status `member` or `pending`, created_at). Read with `supabase.from(...)`; every write is an `rpc` call: `create_community`, `update_community`, `join_community` (returns `member` or `pending`), `cancel_join_request`, `respond_to_join_request`, `leave_community`, `remove_community_member`, `delete_community`. Arguments are named `p_...` (see the decisions file for the exact names).
- Errors arrive as PostgREST 400 with the code as the message (`name_taken`, `not_owner`, `already_member`, ...) or SQLSTATE 23514 with a constraint name for bad field values. The app must map each to a plain sentence.
- `community_members.user_id` has a foreign key to `profiles`, so an embedded select can read `display_name` and `username`. Profiles of deleted accounts are hidden by the profiles policy.

## Next step: slice 3c (screens), NOT STARTED
Screens: Communities tab list with discovery and search, community detail, create community, edit settings. Renz cares how the app looks: these are new patterns, so read the design skills first, show mockups in chat, and ask for approval with one tappable question before building. Suggested order of questions (one at a time, numbered, short): (1) what a list row shows (picture placeholder, name, member count, membership type?), (2) how search works (name only is the safe default; the database has no search function yet, `ilike` on `name` through PostgREST works) and whether the list is paged, (3) where the Join / Request / Leave actions sit on the detail screen, (4) the create and edit form layout (reuse `TextField` with `counter`, `Button`, `BackHeader`), (5) how the member list and owner-only controls are shown. Then slice 3d (membership flows: join, request, cancel, approve, decline, leave, remove, change type, delete) can reuse the same screens. Slice 3f (picture, shareable link, Copy Link, native share, QR) needs two decisions first: a bucket and rules for community images (the avatars bucket is folder-per-user) and the link scheme (there is no domain yet).
- Reuse the shared components named in `CLAUDE.md` (`Button`, `TextField`, `FormError`, `BackHeader`, `ScreenHeader`, `Avatar`, `SettingsGroup`, `SettingsRow`) and the tonal in-app style approved on 8 Dec 2026.
- Do not read `communities.avatar_path` as a profile picture path: community pictures come in 3f.

## Awaiting verification
- NOT tested on hosted: names in scripts with combining marks (Thai, Devanagari) and any non-English name. The name check uses the regex class `[[:alnum:]]`, which depends on the database locale. Accented Latin and Cyrillic pass locally. Test before promising "any language" in the app copy.
- iOS is untested for everything. Web is untested for Settings and the unconfirmed log-in redirect.
- Password reset landing: the approved design says the person stays signed in and lands on the tabs, but Renz once reported landing on the log-in screen. Test it later with numbered checks (after a reset, is the Profile tab signed in?).
- How long a removed profile picture stays loadable with the 1 minute cache setting (not measured).
- The Save button on Edit profile is not pinned: check that the keyboard does not cover the bio field on Android.
- The unread badge on the bell has not been seen.

## Still open
- Open items 1 to 5, 7 and 8 (later phases), 9, 10, 13, 15. Open item 6 (account deletion) is designed and partly prepared (the communities helper exists), not built.
- Not decided: whether older screens should be softened to the tonal style.
- Security notification emails and sign-out of other sessions after a reset are deferred, but PRD section 15 lists them: revisit before release.
- No way yet to ask existing accounts to accept a changed Terms version.
- Optional `account-email` hardening (warm timing check, `SMTP_FROM`).
- Privacy Policy text about photo metadata only after iOS is checked.
- Account deletion, when built, must remove the avatar file through the Storage API with the service role (the Privacy Policy promises it) and must call `release_user_communities`.

## Before the app is shared
Delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`): auth user, leftover profile row AND any files in their `avatars` folder (deleting a user does not remove them). Because profiles has no link to the auth users table, also check there are no `communities` or `community_members` rows left for them (the account deletion helper normally handles this). Review the legal drafts against the built features, buy a domain and move email to a domain-verified provider.

## Working notes
- Renz cares how the app looks. For a new pattern, show a mockup and ask for approval with one tappable question. Your proposals are not decisions until he approves them.
- Ask one fact per question and number them. He answers "all good", "all yes" or one word: give numbered checks and say which matter most. When you ask for a command's output, name the exact command. He sometimes sends only some outputs: re-ask the missing item briefly.
- Give commands only in code blocks and say where to run them (PowerShell in the repo, the Supabase dashboard SQL Editor in the browser, the emulator).
- `git diff` of docs with very long lines gets cut by the pager when he copies it. Use `git --no-pager diff --stat` and ask for `git --no-pager diff <file>` only when the content matters.
- He questioned the `Co-Authored-By` and `Claude-Session` commit trailers. Give plain `git commit -m` commands.
- Delivery that works: file cards into Downloads, a guarded one-line move, guarded `.ps1` for edits (`powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`; the script writes nothing unless every needle occurs exactly once, keeps CRLF, writes UTF-8 without BOM), then checks, then `git status`, then commit. Use unique file names. Verify each needle against the uploaded copy of the file with `grep -cF` before sending a script (an uploaded copy may be older than the repo: a needle added by an earlier script of the same session will not be in it).
- Never give a multi-line `if` / `else` to paste. PowerShell variable names are not case sensitive.
- Lint: `react/no-unescaped-entities`, `react-hooks/set-state-in-effect`, `react-hooks/exhaustive-deps`.
- You can type-check new files before sending them: install the same package versions in a temporary folder with small stand-ins for project files.
- You can also run new SQL and its pgTAP tests in the sandbox before sending them: `apt-get update`, then `apt-get install -y postgresql-16 postgresql-16-pgtap`, start the cluster with `pg_ctlcluster 16 main start`, create the roles `anon`, `authenticated`, `service_role`, a schema `auth` with an `auth.uid()` that reads `request.jwt.claims`, a schema `extensions` holding pgTAP, a `profiles` table shaped like the real one, and `alter default privileges in schema public revoke all on tables from anon, authenticated, service_role` (this emulates the baseline migration). Run the files as the postgres user with `psql -t -A`. This caught nothing wrong in slice 3a but is a cheap safety net; the real local run is still the test of record.
- WebFetch only opens addresses that a search result or Renz gave: search first.
- Never ask for secrets. Check current Supabase and Expo docs before writing an auth, Storage, picker or database call.
- pgTAP and Storage: direct SQL deletes on `storage.objects` need `storage.allow_delete_query = 'true'`; a data-modifying `with ... delete ... returning` cannot sit inside `select is(...)`. In pgTAP, `throws_ok(sql, sqlstate, message, description)` with `null` for the message checks only the code. To act as a user: `set local role authenticated;` and `select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated"}', true);`.
- Hosted check scripts: PowerShell with .NET `HttpClient`, hidden `Read-Host -AsSecureString` password prompt (the email may be typed normally), one PASS or FAIL line per check, cleanup at the end in a `finally` block. They live in Downloads, not in the repo (`check-avatar-file.ps1`, `check-communities-hosted.ps1`). Signing in for a hosted check works with `POST /auth/v1/token?grant_type=password` and the `apikey` header.
- Hosted cooldown reset (dashboard SQL Editor): `delete from public.account_email_sends;`. A Gmail "+" address works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again (the same happened twice on 8 Dec 2026 with `migration list`). Never `config push` without reading `config diff`.
- Hosted pushes: always `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` first, confirm exactly the expected migration is listed, then the real push, then `migration list --remote=nkajmynmcusknfmgwlgj`.
