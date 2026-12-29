# CubeMeet handoff 92 (30 Dec 2026): step R6, making a Cubemeet

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 6 (6.1 to 6.11), and 4.44 for the rounds sheet
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9.1 ("Create flow")

## State
- R1 to R5b are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.
- `/cubemeet` is `meet-page` before and after, `live/live-cubemeet` while live. Everything behind Manage has the new look.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R5b files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
- Hosted: pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now.
- Still open: "Add people" on the People tile (5.3) and the bin on a spare scramble (5.18). Both are drawn, neither has a database function, and the bin goes against rule 9.8. Each needs a migration and a yes, or stays away.

## This session: R6 only
Three steps: Details, Events, Review. Today `create-cubemeet-form`, `details-step`, `events-rounds-step`, `review-step`, route `/create-cubemeet` (`?id=` resumes a draft).
- 6.1, 6.2 Details: only the name is needed.
- 6.3 to 6.5 Date, place, community: each in its own sheet. "Not yet" leaves the place open. Only communities you own.
- 6.6 to 6.8 Events: picking one gives it a usual format and one round; tapping a round opens the same sheet as 4.44.
- 6.9 to 6.11 Review, making scrambles (phone only, can be skipped), and the question on leaving, only when something was typed.

Edit (5.5, `edit-cubemeet-form`) already has these fields in the new look: share its parts, do not build them twice.

Done when: the screens match Figma on Android and web, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-93.md` for the next step in the roadmap, ask Renz about the commit. Do not start that step.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Check large text (1.3x) at 360 wide early, and every sheet with the keyboard open.
