# CubeMeet handoff 22 (8 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over. Uploaded files usually contain only the docs, NOT the app source, and sometimes only some of the docs. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For app source, ask him to run a clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## First, read in this order
1. `CLAUDE.md` (permanent rules, how Renz wants to be guided, PowerShell notes, screen style)
2. `docs/IMPLEMENTATION_STATUS.md` (the last section, "Handoff 22 state", is the newest), then `docs/DECISIONS_AND_OPEN_ITEMS.md` (the newest sections are "Phase 3 decisions", "Phase 3 database built", "Phase 3 screens design" and "Phase 3 screens redesign")
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (the database security pattern is mandatory for every new table), `docs/RECOVERY.md`, and `docs/PRD.md` section 4 (Communities) and section 14 (profiles and social)
4. Older handoffs are history. Their still-valid notes are in `CLAUDE.md` and below.

Then ask for `git status` and `git log --oneline -8` as two separate commands. Before any UI work, read ALL the design skills named in `CLAUDE.md`, section "UI work", and tell Renz which were used. (In the previous session the `ui-ux-pro-max` references folder, including `pro-rules.md`, was not present in the sandbox, so only its SKILL.md was read; the impeccable scripts cannot run, so apply the rules by hand.)

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Project folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, Supabase CLI 3.5.0, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last APP commit: 81865e3 (feat: communities and membership tables, functions and tests). Docs commits since: 49f9ec1 (handoff 21 docs), then "docs: Phase 3 screens design" and possibly "docs: expanded member row layout", then the handoff 22 docs commit. Ask for `git log --oneline -8` to confirm. The tree should be clean except the untracked `a.out`, which must never be committed. Stage files by NAME.
- Phase 2 is complete. PHASE 3 DATABASE IS BUILT AND ON HOSTED (slices 3a and 3b; 8 migrations, 165 local tests). Nothing in `src/` uses the communities tables yet; the Communities tab is still a placeholder.
- Slice 3c (screens) was DESIGNED this session in mockups shown in chat, but NO screen code is written and NO source files were received (the previous session never got them). All design decisions are in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

## Design decisions of this session (full text in the decisions file)
Answered one by one: search matches the community NAME only (`ilike` on `name`); the detail screen puts one full-width action button directly under the community info, scrolling with the page, with a label that follows the person's state ("Join community", "Request to join", tonal "Cancel request", tonal "Leave community", and "Edit community" for the owner); the create and edit form picks who can join with two selectable rows (Open, Approval) with a one-line explanation each, Name and Description use `TextField` with counters 0/50 and 0/300, and on Edit a red "Delete community" group sits below "Save changes"; the detail screen has a "Join requests" group (only while there are pending requests; owner sees approve (check) and decline (cross) icon buttons at the right edge of each row, accessible labels "Approve request" and "Decline request", others see names only) and a "Members" group (owner first with an "Owner" tag; the owner sees a "..." button at the right edge of other rows; tapping it expands the row inline: the dots are replaced, on the same line as avatar and name, by a red "Remove" button then "Cancel" at the far right edge; accessible label "Remove <name> from community").

REDESIGN (owner found the first mockups plain and asked for a modern, premium, cubing-themed look with clear hierarchy). He chose "direction B", cover cards, and refined it. This SUPERSEDES the plain list row. Approved Communities list card:
- Heading "Communities" (Bricolage Grotesque extrabold 28), the search field, then one white card per community (20 px corners, no outline).
- Cover band 76 px high, blue gradient 135 degrees from #1B3FB8 to #4B78FF, the same for every community, NO sticker mark. The owner asked for gradients, which overrides the skills' warning about decorative gradients; keep gradients to this band, in palette blues.
- Badge "Open" (green text) or "Approval" (gray text) as a white pill, centered vertically on the band, at its right edge.
- Emblem: 60 px rounded square (16 px corners, 3 px white border), left, overlapping the bottom of the band. It is the DEFAULT community picture: a 3x3 sticker grid generated from the name (seeded hash, same name gives same grid; colors from #2457F5, #7FA1FF, #DCE9FF, #151A24 only). A real picture (slice 3f) replaces it.
- The community name is the strongest element: Bricolage Grotesque extrabold 26 px, line height 32, one line, ellipsis when too long (the detail screen shows the full name). Under it the member count in 14 px muted text with tabular numerals ("128 members", "1 member").
- At the right, member circles as tall as name plus count together (56 px, 3 px white border, overlapping by about 20 px, initials). At most TWO member circles, then one "+n" circle in light gray where n is the number of members not shown (128 members show "+126", 3 members show "+1", one or two members show no "+n").
- Mockup colors in chat were approximations of the app tokens (primary #2457F5, ink #151A24, surface #F6F7F9). The PRD plans a community PICTURE (cropping, repositioning, default images), not a separate cover banner; whether an upload may also replace the gradient band is a slice 3f decision. Cube colors stay reserved for meaning (the owner's earlier rule); direction C, which used them as decoration, was NOT chosen.
- Not yet drawn in the new style (do these next, one at a time, mockups first, one approval question each): (1) the detail screen with the same gradient hero (name large, emblem, badge, member circles, button under the info), (2) the create and edit form, (3) the join requests and members groups, (4) the empty state of the list (no communities yet or no search result) and the loading state. Paging (20 per page with a "Show more" row) is Claude's proposal, not approved.

## Next step: slice 3c, in this order
1. Confirm git state. Then ask Renz to run the clipboard command for these files and paste the result: `src\app\(tabs)\communities.tsx`, `src\app\(tabs)\_layout.tsx`, `src\components\ui\button.tsx`, `src\components\ui\text-field.tsx`, `src\components\ui\avatar.tsx`, `src\components\ui\screen-header.tsx`, `src\components\ui\settings-group.tsx`, `src\features\auth\settings.tsx`, `src\lib\supabase.ts`, `tailwind.config.js` (if a path is missing, ask for `Get-ChildItem src\app -Recurse -Name`).
2. Show the detail screen mockup in the new style, get one approval, then the form, then the member groups (each as a short mockup; keep the approved rules above).
3. Build in small steps: the list screen first (cards, search, loading and empty states), then the detail screen, then the form and settings. Membership flows are slice 3d. Each step: complete files, guarded scripts, checks, commit. Before building, check in the current PostgREST and Supabase docs how to read a member count and the first two members per community in one query (`communities` with embedded `community_members`); the database has no list function and a new view or function needs the security pattern.
4. Slice 3f (community picture, link, QR) still needs a bucket decision and a link scheme.
- Reuse the shared components named in `CLAUDE.md` where they fit. The new card, emblem, member circles and gradient band are new components: put them in `src/features/communities/` (the emblem and member circles may later move to `src/components/ui`).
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
- Design feedback style (8 Dec 2026): Renz judges looks closely and iterates in small rounds ("can the buttons be at the rightmost side", "make the name more emphasized"). Answer each change with a fresh mockup, say plainly when a request has a cost (for example a longer label that does not fit beside the name, a rule it bends), and record only what he approves. When he asks "what do you recommend?", give one recommendation with reasons and then ask one tappable approval question. He likes clear hierarchy, aligned rows and a premium, cubing-themed look (modern apps as reference), but not clutter.
- Mockups in chat are drawn with the Visualizer (load its `mockup` module first, put short text before and after each widget, no emoji, Tabler icons). Use the real app fonts (Bricolage Grotesque headings, Instrument Sans body) and the approximate token colors named above, and say that mockup colors are approximations.
