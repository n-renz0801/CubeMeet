# CubeMeet handoff 60 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the bullet "Screen 15 database rules" is new and final).
2. On demand only: `docs/PRD.md` section 5 (5.3 organizer management, 5.9, 5.10 what organizers may do, 5.4 transfer; Renz pastes it with `Select-String -Pattern "organizer" -Context 1,10 | Set-Clipboard`), `docs/ARCHITECTURE.md` (new table pattern), `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff (session 62)
- Screens 01 to 14 are built and real. Screen 15, Organizers, is now REAL too: database, client and screen. Android emulator checks passed for the CREATOR view (list, add with Friends and Everyone search, Added chip, remove, offline errors).
- Database: migration `20261219160000_cubemeet_organizers.sql` is on hosted and local (51 pgTAP tests, all 586 tests pass). It adds `cubemeet_organizers` (cubemeet_id, profile_id, appointed_by, created_at), a trigger that gives every Cubemeet its creator row (backfilled), `appoint_organizer` and `remove_organizer` (creator only, Upcoming or Ongoing), notifications get `cubemeet_id`, category `cubemeets` and type `organizer_appointed`, and `update_cubemeet` and `start_cubemeet` now accept any organizer (organizers cannot change the community). `conclude_cubemeet` and `delete_cubemeet` stay creator only. Types regenerated (`e3beb1d`).
- Client: `organizers-api.ts` (`fetchOrganizers`, `appointOrganizer`, `removeOrganizer`, `OrganizerPerson`), `organizers-screen.tsx` and `add-organizer-sheet.tsx` read and write the database; `organizers-sample-data.ts` is deleted.
- Git: a mistake in session 62: commit `fb119b0` contained ONLY the deletion of the sample file (a `git add` listing an already staged `git rm` path aborts completely). A fix commit with the other files followed, then a docs commit with this handoff. Check `git log` first.

## FIRST
1. Ask for `git status; git log --oneline -5` as ONE command. Expect a clean tree except the untracked `a.out`, and the top commits to be the docs and handoff 60 commit and the fix commit "Finish connecting the Organizers screen to the database (screen 15)". If the fix commit is missing, `organizers-api.ts` and three edited files are uncommitted: stage them by name (do NOT list the deleted sample file).
2. Then continue below.

## What comes next (one small step at a time)
The database is finished; the rest of screen 15 is client work, in this order:
1. Notifications. The appointed person gets a `organizer_appointed` notification (category `cubemeets`, `actor_id` = the creator, `cubemeet_id`). `notifications-api.ts` and the notifications screen do not know this type yet: ask Renz for `src\features\notifications\notifications-api.ts` and the notification row component (clipboard command, paste into the CHAT, not the terminal), add the type, the Cubemeet name, a row text and a tap that opens the Cubemeet page. Ask him the wording (one question).
2. The Cubemeet page (`cubemeet-screen.tsx`, large: ask for it once): the Organizers card should list ALL organizers (creator first with the Creator tag) using `fetchOrganizers`; Edit and Start must show for any organizer (Conclude and Delete creator only). The edit route `/create-cubemeet?id=` also compares with the creator only ("Can't edit this Cubemeet" otherwise) and must accept organizers (`fetchCubemeet` has `creatorId`; add an organizer check). The Manage or See all link rule stays: Manage for the creator of an Upcoming or Ongoing Cubemeet, See all for everyone else (owner approved the link).
3. The Cubemeets tab and `cubemeets-list.ts`: also list published Cubemeets where the person is an organizer, with the Organizer chip (Creator chip stays on own ones; drafts and Your drafts stay creator only). Query the organizers table (`cubemeet_organizers` filtered to the person) and join `cubemeets`.
4. Emulator checks with TWO accounts (a test account as organizer and as visitor): organizer sees no controls on screen 15, can Edit and Start, cannot Conclude or Delete, sees the Cubemeet on the tab with the Organizer chip, gets the notification. Also the Concluded note, the empty and error frames, a long name.
5. Record all of it in the docs, then ask Renz which screen is next (transfer is likely) and for its design picture, ONE picture only. If he has none, offer a brief for another AI (frames, content, style rules, NO layout; written decisions win). Do not build before the picture arrives.
Later slices (do not forget): `delete_cubemeet` must also remove events, rounds, registrations, solves, link and QR code and notifications; ownership transfer (PRD 5.4) changes `creator_id` and must keep the old creator as an organizer (both rows already exist by design) and the new creator's row; account deletion removes organizer roles in unconcluded Cubemeets and keeps them in concluded ones as "Deleted User" (decisions section 5); Activity History table does not exist (organizer changes are not recorded; extend both functions when it is built).

## Docs cleanup still open (found in the session 62 review, none urgent)
- `CLAUDE.md` and `docs/RECOVERY.md` still say `git status` and `git log` as two separate commands and "no trailers"; the owner's preference (19 Dec) is ONE chained command. Offer one small guarded patch. `RECOVERY.md` step 1 lists ROADMAP, ARCHITECTURE and PRD up front (CLAUDE.md says on demand) and cites a CLAUDE.md section "Screen pictures: one at a time" that does not exist (it is "UI rules, Design pictures").
- Decisions section 9 has stale shell text: the screen 06 bullet (`created-cubemeet-store.ts`), the screen 10 bullet ("Tab cards are not connected yet", initials circle, shell switches), the "Shell files to delete" bullet, and the Resume Draft bullet ("Draft not found" for a published Cubemeet, now Edit mode). Replace with one or two lines each (CLAUDE.md rule). The status file is over its 6 KB target; the decisions file is about 30 KB.
- Not recorded as open: the delete-community dialog must say that its Cubemeets are deleted (owner choice, my proposal unconfirmed).

## Design pictures
Renz sent the pictures of the screens built so far, including screen 15. He holds the rest and sends each one only when that screen is about to be built. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
Screen 15 as an organizer or visitor, the Concluded note, empty and error frames, and the notification: nothing checked yet. See also "Not verified" in the status file (iOS and web, edge cases). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He sometimes pastes the clipboard into the TERMINAL by mistake (harmless "not recognized" lines; say "paste into the chat"). He answers tappable questions (`AskUserQuestion`) well: use them for single choices, ONE question at a time.
- Git checkpoint form: ONE chained command `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command. Stage by name; never `a.out`. Never put an already staged deleted file in `git add`.
- File cards get the session prefix (`s63-` next). Edits to existing files go through an all-or-nothing `.ps1` (each needle is a single-quoted string that must occur exactly once; nothing is written if any edit fails). In PowerShell an array holding ONE inner array flattens: write `@(, @(...))`. Replacement files (committed, clean in git) are file cards moved over the old file after checking `git status`. New files: `Test-Path` first (expect False).
- Migrations: name must sort after the newest on hosted (now `20261219160000`; do not use `migration new`, its timestamp is UTC and sorts earlier). Order: write, `migration up`, `test db`, commit, hosted `db push --dry-run`, push, `migration list`, regenerate types (command in `CLAUDE.md`, check that the diff only adds lines or changes the generated columns), `tsc`. The first hosted call often fails with `TransportError`: run it again.
- After adding a route restart `npx expo start -c` before `npx tsc --noEmit`. Lint: set state in promise or timer callbacks, not directly in an effect body.
- Dialogs share one popup shape (centered, 16 px corners, `CARD_SHADOW`, `PillButton`, `DestructivePill`). Skills: read only the opening of `frontend-design` and `impeccable` for a NEW pattern; screen 15 reused approved patterns.
