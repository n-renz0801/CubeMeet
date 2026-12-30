# CubeMeet handoff 102 (30 Dec 2026): step R10, profile and friends

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 8, and D11 with "Rules the pictures do not show"

## State
- R1 to R9b are committed. R9c is built and checked: new, edit, Manage, who can join, hand over, delete, and D14. All of page 7 is done.
- Nineteen migrations are on local and NOT on hosted (`20261228100000` to `20261230170000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R9c is still uncommitted, ask Renz about that commit first.

## This session: R10
Page 8 has 19 screens, so propose a split first, for example:
- R10a: records (8.1), results by event (8.2, 8.3), Cubemeets (8.4), new person (8.5, 8.6), without an account (8.7).
- R10b: edit and photo (8.8, 8.9), someone else (8.10 to 8.15), friends (8.16 to 8.19).

D11 is a migration for 8.2: a read function that gives a person's results with the place in each round, next to `list_concluded_results`. Explain it and wait for the yes. Database and pgTAP tests first.

Done when: the screens match Figma on Android and web; pgTAP, typecheck, lint and prettier pass; docs updated.

## Working notes
- Two motions of the design are not built, no step names them: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Ask Renz if they want them.
- `usePageLoad` (`src/features/cubemeets/page-load.ts`) lets only the newest read change the page. After a failed write, show the error and refresh without waiting for it, or the button keeps spinning.
- Do not run typecheck and lint beside the emulator and Metro: the laptop runs out of memory. For the web, a static export served locally is steadier than Metro.
- `.env` points to HOSTED: override the URL and key for the test command only. If a Metro already runs on 8081, look in its bundle for the address it uses; a local one can be used as it is.
- If `adb` stops answering, the emulator froze: stop it, start it again, read density (420) and font scale (1.15) back.
- To test "no connection", replace `window.fetch` on the web.
- Look at button labels on Android itself: the screen reader text is right even when the drawn label is cut.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
