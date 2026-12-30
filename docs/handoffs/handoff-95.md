# CubeMeet handoff 95 (30 Dec 2026): step R7b-1, the screens of Home

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: Navigation, page 2, "Rules the pictures do not show"

## State
- R1 to R7a are done and committed. A usage limit ended the last session after the DATABASE part of R7b-1.
- Renz approved the split: R7b-1 (tabs, list to `/cubemeets`, stage, people on the cube, Waiting for you, Also live, Coming up), then R7b-2 (Lately, People you met with friend buttons, turning the cube). Lately needs its own yes for the database.
- Built, LOCAL only: `20261230130000_finished_at.sql` and `20261230140000_home.sql`, tests in `supabase/tests/home.test.sql` (1839 tests pass), types regenerated. The comments in the migration explain every column.
- No app code is written yet: three tabs, the list still on `/`.
- Sixteen migrations are on local and NOT on hosted (`20261228100000` to `20261230140000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If the database part is still uncommitted, ask Renz about that commit first.

## This session: the screens of R7b-1
- Four tabs with `TabPill` (today only a drawing) instead of `NativeTabs`; Communities and Profile need room for it too. `/cubemeets` for the list: give `cubemeets-screen` the `tab` prop of `Page`, delete `TAB_BAR_ROOM`.
- Decide every `"/"` that means the list: `use-leave-guard`, `create-cubemeet-form`, `create-cubemeet-screen`, `cubemeet-screen`, `manage-screen`, `search-screen`, `visitor-meet-screen`, `your-drafts-screen`, and check log-in, sign-up, reset, notifications, legal.
- `list_home_cubemeets` returns the rows in order: the first is the stage (`place` 1 to 7), other rows with `place` 1 to 4 are Also live (three, then the arrow). No rows: "Nothing planned"; `list_cubed_with` fills that cube.
- Solves and the leader on the stage (2.1): `list_round_results` and `list_round_records` with `my_round.round_id`.
- "Start Final": `list_home_waiting`; it opens the Cubemeet with the list of 4.10.
- Coming up: `list_cubemeets`. Visitors: only `list_public_cubemeets`.
- Reuse `MeetRow`, `useJoin`, `GlassPill`, `PillButton`. `docs/design/home-1.html` holds the shapes of the cube and the ticket.

## Ask Renz
- 2.7 and 2.19 show a just-ended Cubemeet on the stage while another one is coming up. The written order puts coming ones first, so 2.7 would rarely be seen. Built as written.

Done when: the screens match Figma on Android and web, tests, typecheck, lint and prettier pass, docs updated.

## Working notes
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
- Docker must run. Log-in also needs `npx supabase functions serve`.
- Two pages with a stage can be open at once on the web: SVG gradients need an id of their own (`useId`).
