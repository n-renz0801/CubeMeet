# CubeMeet handoff 20 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. Uploaded files usually contain only the docs, NOT the app source, and sometimes only some of the docs. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For app source, ask him to run a clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## First, read in this order
1. `CLAUDE.md` (permanent rules, how Renz wants to be guided, PowerShell notes, screen style)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md` (the last sections are the newest: "Profile picture verification and privacy text" and "Phase 3 plan (proposed)")
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (the database security pattern is mandatory for every new table), `docs/RECOVERY.md`, and `docs/PRD.md` section 4 (Communities) and section 14 (profiles and social)
4. Older handoffs are history. Their still-valid notes are in `CLAUDE.md` and below.

Then ask for `git status` and `git log --oneline -8` as two separate commands. Before any UI work, read ALL the design skills named in `CLAUDE.md`, section "UI work", and tell Renz which were used.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Project folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- `git log` should show, newest first: the handoff 20 docs commit, d9e85c7 (docs: profile picture verification and privacy text), 66b09ef (docs: privacy policy covers profile pictures), cd238fc (docs: handoff 19), f72f0de (feat: avatar badge and menu on Edit profile). The tree should be clean except the untracked `a.out`, which must never be committed. Stage files by NAME.
- PHASE 2 IS COMPLETE (Authentication and profiles, with profile pictures). The picture file was checked on Android and on web with a real GPS photo: 512 by 512, 49.8 KB and 18.8 KB, no EXIF or XMP segment (only APP0 and an ICC profile in APP2). Old-file deletion in Storage works (one file after a replace, empty after Remove photo). The web picture flow works.
- The Privacy Policy draft now covers pictures. `LEGAL_VERSION` is `2026-12-08-draft` and the draft date is 8 December 2026 (owner approved the bump).
- No database change since the avatars migration. Local database tests were last run with 7 files, 85 tests passing. Hosted has seven migrations.

## Next step: Phase 3 (Communities), PLAN PROPOSED, NOT YET APPROVED
Nothing in this section is a decision. Present it to Renz in short form, then ask the questions one at a time (numbered, one fact each; use the tappable question tool for single choices).

PRD section 4 says: open or approval-based membership (the owner can change it); all communities are discoverable to logged-in users; no separate public/private setting; one owner at a time, ownership transferable to a registered user who must accept; simple community roles, separate from Cubemeet permissions; invitations by in-app notification (accept or decline, never expire, withdrawable, no duplicates, cannot bypass membership rules); profile pictures, permanent unique shareable URLs, Copy Link, native sharing, QR code, default images; deleting a community also deletes its associated Cubemeets (these do not exist until Phase 5).

CONTRADICTION TO FLAG BEFORE BUILDING: the ROADMAP puts invitations and ownership transfer in Phase 3, but both need in-app notifications, which the ROADMAP puts in Phase 4. Options: (A) build the community core in Phase 3 and do invitations and ownership transfer right after the Phase 4 notifications (recommended, no extra table now); (B) build a minimal notifications table inside Phase 3; (C) swap the order of Phases 3 and 4. Ask this first.

Proposed database (draft, to approve before any migration):
- `communities`: id, owner_id, name, description, membership_type (`open` or `approval`), avatar_path (nullable, picture handled later), created_at, updated_at.
- `community_members`: community_id, user_id, status (`member` or `pending`), created_at; one row per person and community. A pending row is a join request for an approval-based community.
- Later (after the notifications decision): `community_invitations` and `community_ownership_transfers`.
- Every table follows the pattern in `docs/ARCHITECTURE.md`: RLS on, explicit grants, one policy per operation and role, `(select auth.uid())`, pgTAP tests. Reads for `authenticated` only (communities are discoverable to logged-in users; `anon` gets nothing).
- Privileged or atomic operations as `security definer` functions with a fixed `search_path`, revoked from public and anon: create community, update settings, join (open gives member, approval gives pending), cancel a request, approve or decline a request, leave (the owner cannot leave without handing over), remove a member (owner only), delete community (owner only; before Phase 5 it removes only the community and its members).
- Account deletion rules from the approved design apply: deletion is blocked while the person owns a community; memberships of a non-owner are removed. Settle whether the Phase 3 migration adds a tested helper for this now or the rule is recorded and added when the deletion function is built (the design recommends adding each phase's rule and test in the same migration).

Proposed slices, each with explain, DB changes, implementation, tests, format, lint, typecheck, docs, checkpoint:
1. 3a database: migration, pgTAP tests, local run, types.
2. 3b hosted push (dry run first), types regenerated.
3. 3c screens: Communities tab list with discovery and search, community detail, create community, edit settings. New patterns need mockups first and one approval question.
4. 3d membership flows: join, request, cancel, approve, decline, leave, remove, change membership type.
5. 3e invitations and ownership transfer (after the notifications decision).
6. 3f picture, shareable link, Copy Link, native share, QR. Needs decisions: a bucket for community images (the avatars bucket and its policies are folder-per-user, so a community picture needs its own rules), and the link scheme (there is no domain yet).

Questions to ask one at a time, in this order:
1. Notifications dependency: option A, B or C above (recommend A).
2. Community fields and rules: name length and characters, whether names must be unique, whether a description exists and its length limit (the PRD names pictures and URLs but gives no field list; do not invent fields).
3. Who can see a community's member list (the PRD does not say; it only says membership rules govern member-only functionality).
4. Whether the owner also has a `community_members` row (recommended: yes, so one query lists everyone, with the owner derived from `owner_id`).
5. When the owner switches from approval to open, what happens to pending requests: approved at once, declined, or left pending.
6. The account deletion hook timing (see above).

## Awaiting verification
- iOS is untested for everything. Web is untested for Settings and the unconfirmed log-in redirect (Profile and Edit profile were opened on web and loaded; the picture flow works).
- Password reset: the approved design says the person stays signed in and lands on the tabs, but Renz once reported landing on the log-in screen. Whether he was signed in there is unknown. He chose to go to Phase 3 first. Test it later with numbered checks rather than asking again: after a reset, is the Profile tab signed in?
- How long a removed picture stays loadable with the 1 minute cache setting (not measured). `expo-image` keeps its own device copy (not tested).
- The Save button on Edit profile is not pinned: check that the keyboard does not cover the bio field on Android.
- The unread badge on the bell has not been seen.

## Still open
- Open items 1 to 5, 7 and 8 (later phases), 9, 10, 13, 15. Open item 6 is designed, not built (see the account deletion design).
- Not decided: whether older screens should be softened to the tonal style.
- Security notification emails and sign-out of other sessions after a reset are deferred, but PRD section 15 lists them: revisit before release.
- No way yet to ask existing accounts to accept a changed Terms version.
- Optional `account-email` hardening (warm timing check, `SMTP_FROM`).
- When Privacy Policy text about metadata is wanted ("photo location data is removed"), check iOS first. The policy does not claim it now.
- Account deletion, when built, must remove the avatar file through the Storage API with the service role, because the Privacy Policy now promises it.

## Before the app is shared
Delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`): auth user, leftover profile row AND any files in their `avatars` folder (deleting a user does not remove them). Review the legal drafts against the built features, buy a domain and move email to a domain-verified provider.

## Working notes
- Renz cares how the app looks. For a new pattern, show a mockup and ask for approval with one tappable question. Your proposals are not decisions until he approves them.
- Ask one fact per question and number them. He answers "all good", "all yes" or one word: give numbered checks and say which matter most. When you ask for a command's output, name the exact command; once he sent the output of an earlier step instead, and once he pasted the whole previous terminal log again. Re-ask the missing item briefly.
- Give commands only in code blocks and say where to run them (PowerShell in the repo, the Supabase dashboard SQL Editor in the browser, the emulator).
- `git diff` of docs with very long lines gets cut by the pager when he copies it. Use `git --no-pager diff --stat` and ask for `git --no-pager diff <file>` only when the content matters.
- He questioned the `Co-Authored-By` and `Claude-Session` commit trailers. Give plain `git commit -m` commands.
- Delivery that works: file cards into Downloads, a guarded one-line move, guarded `.ps1` for edits (`powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`; the script writes nothing unless every needle occurs exactly once, keeps CRLF, writes UTF-8 without BOM), then checks, then `git status`, then commit. Use unique file names. Verify each needle against the uploaded copy of the file with `grep -cF` before sending a script.
- Never give a multi-line `if` / `else` to paste. PowerShell variable names are not case sensitive.
- Lint: `react/no-unescaped-entities`, `react-hooks/set-state-in-effect`, `react-hooks/exhaustive-deps`.
- You can type-check new files before sending them: install the same package versions in a temporary folder with small stand-ins for project files.
- WebFetch only opens addresses that a search result or Renz gave: search first.
- Never ask for secrets. Check current Supabase and Expo docs before writing an auth, Storage, picker or database call.
- pgTAP and Storage: direct SQL deletes on `storage.objects` need `storage.allow_delete_query = 'true'`; a data-modifying `with ... delete ... returning` cannot sit inside `select is(...)`.
- Hosted check scripts: PowerShell with .NET `HttpClient` or `Invoke-WebRequest`, hidden `Read-Host -AsSecureString` password prompt, one PASS or FAIL line per check, cleanup at the end, and a fresh query string or a listing so a cache cannot fool the check. The picture check script `check-avatar-file.ps1` (reads only the base URL from `.env`) lives in Downloads, not in the repo.
- Hosted cooldown reset (dashboard SQL Editor): `delete from public.account_email_sends;`. A Gmail "+" address works as a new test address. The first hosted CLI call often fails with `TransportError`: run it again. Never `config push` without reading `config diff`.
