# CubeMeet handoff 89 (30 Dec 2026): step R4b, entering times

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 4, 4.19 to 4.41, "Rules the pictures do not show"
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9.5 and 9.8

## State
- R1 to R4a are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.
- The live page is `src/features/cubemeets/live/live-cubemeet.tsx`. It still opens the older `EntrySheet`, `ScramblesSheet` and `AddPeopleSheet`.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R4a files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
Hosted: pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now: rounds finish by themselves, the last one ends its event.

## This session: R4b only
The scramble, the timer, the keypad, fixing a time, the three dots, adding people. No new tables.

- 4.19: tapping someone opens their next attempt with its scramble, whoever it is. `list_attempt_scrambles` gives it to everyone in the Cubemeet, once the round has started.
- 4.20 to 4.25: keep the timer's rules (hold 300 ms, tap to stop, saves at once, 17 s of inspection is a DNF, the time stays on screen when saving fails).
- 4.28 to 4.30: a finished round can be fixed too, by everyone in the Cubemeet, until the Cubemeet is finished.
- 4.37 to 4.40: redo only for an attempt without a time. DNS and the dots are for organizers.
- `/cubemeet-round` also opens these sheets and stays until R5a: keep it working.

Done when: the screens match Figma on Android and web, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-90.md` for R5a, ask Renz about the commit. Do not start R5a.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Large text (1.3x) at 360 wide broke the most on the live page: check it early.
