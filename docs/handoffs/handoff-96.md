# CubeMeet handoff 96 (30 Dec 2026): step R7b-2, the rest of Home

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 2 and "Rules the pictures do not show"

## State
- R1 to R7a are committed. R7b-1 is built and checked: four tabs in the floating pill, the list on `/cubemeets`, Home with its stage, people on the cube, Waiting for you, Also live, Coming up.
- A Cubemeet that just ended stands on the stage for its three days, before the next one coming up (Renz, 30 Dec 2026; built).
- Seventeen migrations are on local and NOT on hosted (`20261228100000` to `20261230150000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R7b-1 is still uncommitted, ask Renz about that commit first.

## This session: R7b-2
- Lately (records, podiums, friends going): needs a database function, so propose it and wait for the yes. Database and tests first.
- People you met with friend buttons, under a Cubemeet that just ended (2.7, 2.19): `list_cubed_with` gives people, not yet whether they are friends.
- Turning the cube (2.18 to 2.24): `src/features/home/people-cube.tsx` draws one fixed view from `cube-shapes.ts`; turning needs the other faces.
- Home coming up in 3 seconds the first time (page 10) is not built; it was not part of R7b-1.

Done when: the screens match Figma on Android and web, tests, typecheck, lint and prettier pass, docs updated.

## Working notes
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
- Docker must run. Log-in also needs `npx supabase functions serve`.
- Home has eight situations. To see them, make test Cubemeets with the app's own functions as in `supabase/tests/home.test.sql`, then leave Home and come back.
- A name in the middle of the stage breaks into even lines (`textBreakStrategy="balanced"`, `text-wrap: balance` on the web).
