# CubeMeet handoff 93 (30 Dec 2026): step R7a, the list and what visitors can read

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: 3.1 to 3.8 and 3.16, D9 and D12
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9 (read rule) and 9.1 ("Cubemeets list")
5. `docs/ARCHITECTURE.md`: reading without an account

## State
- R1 to R6 are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.
- Making and editing a Cubemeet share `details-step`.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R6 files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
- D9 (visitors read published Cubemeets through new functions) and D12 (search also finds the place): each migration needs a yes. Propose both with their tests before writing screens.
- Hosted: pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now.
- Still open: "Add people" on the People tile (5.3) and the bin on a spare scramble (5.18). Neither has a database function, and the bin goes against rule 9.8.

## This session: R7a only
- D9: visitors see name, dates, place, description, events, live round and whether joining is open. NEVER people, numbers, organizers, times or the meeting link. The tables stay closed to `anon`.
- 3.1 to 3.3: a switch Coming up, Mine, Finished; live first, month groups, plain rows. No filter pills, status chips or cover cards.
- 3.4 to 3.6: empty, search over all three lists, no match. 3.7: your drafts.
- 3.8, 3.16: the list and one Cubemeet without an account.

Today: `cubemeets-screen`, `meet-card`, `your-drafts-screen`, `log-in-prompt`, `meet-page`. The list stays at `/` and the app keeps three tabs until R7b. `cubemeet-cover` goes when nothing uses it.

Done when: the screens match Figma on Android and web, database tests, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-94.md` for the next step in the roadmap, ask Renz about the commit. Do not start that step.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Delete test people and Cubemeets before `npx supabase test db`.
