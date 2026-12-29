# CubeMeet handoff 91 (30 Dec 2026): step R5b, people and scrambles

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 5 (5.8 to 5.19)
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9.1, 9.3 and 9.7

## State
- R1 to R5a are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.
- `/cubemeet` is `meet-page` before and after, `live/live-cubemeet` while live and for reading a finished event. `/cubemeet-manage` is `manage-screen`; its rows open the screens R5b rebuilds.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R5a files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
- Hosted: pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now.
- 5.3 draws an "Add people" button on the People tile. No database function adds someone to a Cubemeet (only to an event of a live one), so the tile has an arrow today. Building it needs a migration and a yes, or the button stays away.

## This session: R5b only
- 5.8 to 5.10 People: search, a person's events, take out of an event, remove. Today `participants-screen`, `participant-removal-sheet`.
- 5.11, 5.12 Registration: open, limit, close by itself. Today `registration-settings-screen`.
- 5.13, 5.14 Organizers. Today `organizers-screen`, `add-organizer-sheet`.
- 5.15, 5.16 Hand it over: waits for the other person, can be taken back. Today `transfer-picker-screen`, `ownership-section`.
- 5.17 to 5.19 Scrambles: a new page, one round, adding your own. A round's scrambles show ONLY once it has started. Until then the Scrambles tile in Manage opens the first event that has none: point it at the new page.

Done when: the screens match Figma on Android and web, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-92.md` for the next step in the roadmap, ask Renz about the commit. Do not start that step.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Check large text (1.3x) at 360 wide early: Android breaks a long word in the middle and drops the last word of a tight heading.
