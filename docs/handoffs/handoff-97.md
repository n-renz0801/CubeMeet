# CubeMeet handoff 97 (30 Dec 2026): step R8, getting in

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 1, screens 10.1 to 10.10 and "Rules the pictures do not show"

## State
- R1 to R7b-1 are committed. R7b-2 is built and checked: Lately, People you met, the cube that turns with names on tap.
- Eighteen migrations are on local and NOT on hosted (`20261228100000` to `20261230160000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R7b-2 is still uncommitted, ask Renz about that commit first.

## This session: R8
- Getting in (1.1 to 1.15): first screen, sign up in steps, the badge, log in, forgotten details, new password, accounts on this phone.
- The intro and the outro (10.1 to 10.10). The intro plays only for people who are not logged in.
- No database work is planned. If the step is too large for one session, propose a split first.

Done when: the screens match Figma on Android and web, tests, typecheck, lint and prettier pass, docs updated.

## Working notes
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
- Docker must run. Log-in also needs `npx supabase functions serve`.
- Gestures: `react-native-gesture-handler` has no root view in the app; `TurningCube` brings its own `GestureHandlerRootView`.
- Never read a shared value while drawing (Reanimated warns): read it in the tap or the frame.
- Soft shapes in SVG: faint shapes in each other without an outline (`lately-cards.tsx`); Android adds an outline to the fill.
- Records in test data need an earlier `published_at` (or `starts_at`) on the older Cubemeet.
