# CubeMeet handoff 104 (30 Dec 2026): step R12, the checks

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md` (its "Not verified" list is the work of this step)
2. `docs/redesign-handoff.md` (testing without real data)
3. `docs/SCREENS.md`: page 10 (10.18 to 10.32)

## State
- R1 to R10 are committed. R11 is built and checked: settings, accounts, feedback, terms, delete account, notifications. The old parts, text sizes, corners and colors are deleted.
- Twenty migrations are on local and NOT on hosted (`20261228100000` to `20261230180000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R11 is still uncommitted, ask Renz about that commit first.

## This session: R12
No migration planned. Check every screen at 360 and 320 wide, with large text, with reduced motion and with a screen reader, against 10.18 to 10.32, and fix what breaks. iOS and a real phone need Renz: ask which phone they have. Probably two sessions: a) sizes and large text, b) motion, screen readers, a real phone.

Done when: the list in the status file is worked off or says what stays open; typecheck, lint and prettier pass; docs updated.

## Questions for Renz (one at a time)
- Two motions of the design are not built: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Wanted?
- PRD 462 names deleting a single notification; Figma has only Clear all, so it is gone. Change the PRD?
- Nothing in the app uses `@expo/vector-icons` any more. Remove the package?
- Pushing the twenty migrations to hosted, before anyone uses the new app there.

## Working notes
- At 360 wide and 1.3x text the third choice in Send feedback ("Improvement") shrinks to fit.
- Do not run typecheck, lint or the first Metro bundle beside the emulator: the laptop runs out of memory. Bundle first, then start the emulator. For the web, a static export served locally is steadier than Metro.
- `.env` points to HOSTED: override the URL and key for the test command only.
- Opening pages by deep link during a log-in leaves the log-in page underneath; start the app fresh before judging where it lands.
- Test notifications need the same `created_at` as their request (within a minute), or they show no answer buttons.
- Read density (420) and font scale (1.15) back before closing the emulator.
- To test "no connection", replace `window.fetch` on the web.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
