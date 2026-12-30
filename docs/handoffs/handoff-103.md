# CubeMeet handoff 103 (30 Dec 2026): step R11, settings and notifications

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 9 (9.1 to 9.14)

## State
- R1 to R9 are committed. R10 is built and checked: profile (own, someone else's, without an account), records, results, Cubemeets, edit, photo, friends, finding people, and D11.
- Twenty migrations are on local and NOT on hosted (`20261228100000` to `20261230180000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R10 is still uncommitted, ask Renz about that commit first.

## This session: R11
Screens 9.1 to 9.11, no migration planned. One session should do it:
- Settings with the accounts on this phone (9.1), sign out other devices (9.2).
- Feedback (9.3, 9.4; the extra details field goes), terms and privacy (9.5), delete account (9.6 to 9.8).
- Notifications in groups: Waiting for you, Today, Earlier (9.9 to 9.11).

These are the last old screens. Afterwards delete `Screen`, `AppHeader`, `RowSkeleton`, `AnyIcon`, `CountPill`, `HeaderButton`, `StatusChip`, `PersonRow` (keep its type `RowPerson`), the `icon` options and the old sizes in `tailwind.config.js`, after checking that nothing uses them.

Done when: the screens match Figma on Android and web; typecheck, lint and prettier pass (pgTAP if the database changed); docs updated.

## Working notes
- Two motions of the design are not built, no step names them: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Ask Renz if they want them.
- `usePageLoad` (`src/features/cubemeets/page-load.ts`) lets only the newest read change the page. After a failed write, show the error and refresh without waiting for it, or the button keeps spinning.
- Do not run typecheck, lint or the first Metro bundle beside the emulator: the laptop runs out of memory. Bundle first, then start the emulator. For the web, a static export served locally is steadier than Metro.
- `.env` points to HOSTED: override the URL and key for the test command only. If a Metro already runs on 8081, look in its bundle for the address it uses; a local one can be used as it is.
- If `adb` stops answering, the emulator froze: stop it, start it again, read density (420) and font scale (1.15) back.
- To test "no connection", replace `window.fetch` on the web.
- Look at button labels on Android itself: the screen reader text is right even when the drawn label is cut.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
