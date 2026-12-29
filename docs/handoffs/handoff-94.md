# CubeMeet handoff 94 (30 Dec 2026): step R7b, Home as the fourth tab

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 2, and D10
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9 (read rule) and 9.1 ("Home")

## State
- R1 to R7a are done. Fourteen migrations are on the LOCAL database, NOT on hosted: `20261228100000` to `20261228200000` (R3) and `20261230100000` to `20261230120000` (R7a: D9, D12).

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R7a files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
- D10 (new read functions for Home: what is on the stage, Waiting for you, Lately, people you have cubed with): needs a yes. Propose the functions with their tests before writing screens. Home for visitors (2.11, 2.17) may only use the fields of D9.
- Whether R7b is too large for one session; if so, propose a split (the tabs and the stage first, then Lately and the cube you can turn).
- Hosted: pushing the fourteen migrations needs a yes of its own (dry run first). The push also changes the app people use now.
- Still open: "Add people" on the People tile (5.3) and the bin on a spare scramble (5.18). Neither has a database function, and the bin goes against rule 9.8.

## This session: R7b only
- Home is the first of four tabs, with the floating pill. The list moves from `/` to `/cubemeets`.
- Then: give `cubemeets-screen` the `tab` prop of `Page`, and delete `TAB_BAR_ROOM` there (room for the old web tab bar).
- Find every `"/"` that means the list (`goBackOr("/")`, `NotAvailable`, log-in) and decide where each goes.
- The bell left the list in R7a; until Home has it, it is on Communities and Profile.
- Reuse `MeetRow` and `useJoin` for the rows on Home.

Done when: the screens match Figma on Android and web, database tests, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-95.md` for the next step in the roadmap, ask Renz about the commit. Do not start that step.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Delete test people and Cubemeets before `npx supabase test db`.
- Two pages with a stage can be open at once on the web: SVG gradients need an id of their own (`useId`).
