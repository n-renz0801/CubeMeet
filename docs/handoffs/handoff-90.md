# CubeMeet handoff 90 (30 Dec 2026): step R5a, the Cubemeet page

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 3 (3.9 to 3.15, 3.17, 3.18) and page 5 (5.1 to 5.7)
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9.1 and 9.3

## State
- R1 to R4 are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.
- A live Cubemeet is `src/features/cubemeets/live/live-cubemeet.tsx`, entering times is `src/features/cubemeets/entry/`. Before and after it is live, the page is still the older `cubemeet-screen`. The live page's Details and Manage are interim.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R4b files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
Hosted: pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now: rounds finish by themselves, the last one ends its event.

## This session: R5a only
The page before it starts, joining and leaving, starting and finishing, the finished page, Details, Manage, Edit, Delete. No new tables.

- 3.9 to 3.15: the ticket "Count me in", picking events, withdrawing, full and closed.
- 3.17: winners, your results, who went. Read only.
- 5.1 to 5.7: Start, Manage behind the gear, Edit behind the pencil, Finish, Delete. Delete always asks for the name.
- `/cubemeet-round` and `/cubemeet-events` go. A live one already forwards to the live page; an upcoming or finished one still opens them from `events-section.tsx`. Check who links to them, and that rounds of a finished Cubemeet can still be read.
- 3.16 (no account) needs D9: that is R7a, not now. People, organizers, handing over and scrambles are R5b: Manage opens today's screens.

Done when: the screens match Figma on Android and web, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-91.md` for R5b, ask Renz about the commit. Do not start R5b.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- Check large text (1.3x) at 360 wide, and menus and sheets on the web, early.
