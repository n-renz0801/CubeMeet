# CubeMeet handoff 101 (30 Dec 2026): step R9c, making and managing a community

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 7, and D14 with "Rules the pictures do not show"

## State
- R1 to R9a are committed. R9b is built and checked: records (7.9), members (7.11) and the invite sheet (7.12). `/invite-people` is gone.
- Eighteen migrations are on local and NOT on hosted (`20261228100000` to `20261230160000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R9b is still uncommitted, ask Renz about that commit first.

## This session: R9c
- 7.13 New and 7.15 Edit: `community-form`, `community-edit`.
- 7.14 Manage: `/community-manage` is a plain list today.
- 7.16 to 7.18: who can join, hand over (stay or leave), delete.
- D14 is a migration: deleting a community keeps its finished Cubemeets, without a community; the others are deleted. Explain it and wait for the yes. Database and pgTAP tests first, then 7.18 with the new words from `docs/SCREENS.md`.

Done when: the screens match Figma on Android and web; pgTAP, typecheck, lint and prettier pass; docs updated.

## After it: R10
See `docs/ROADMAP.md`.

## Working notes
- Two motions of the design are not built, no step names them: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Ask Renz if they want them.
- `usePageLoad` (`src/features/cubemeets/page-load.ts`) lets only the newest read change the page. After a failed write, show the error and refresh without waiting for it, or the button keeps spinning.
- Do not run typecheck and lint beside the emulator and Metro: the laptop runs out of memory. For the web, a static export served locally is steadier than Metro.
- `.env` points to HOSTED: override the URL and key for the test command only.
- If `adb` stops answering, the emulator froze: stop it, start it again, read density (420) and font scale (1.15) back.
- `adb reverse --remove` does not cut an open connection. To test "no connection", replace `window.fetch` on the web.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
