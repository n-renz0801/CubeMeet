# CubeMeet handoff 105 (30 Dec 2026): after R12, a real phone and going live

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md` (its "Not verified" list)
2. `docs/DECISIONS_AND_OPEN_ITEMS.md` section 12 (before the app is shared)

## State
- R12 is done on the web and the Android emulator: every page at 320 and 360 wide, the main pages at 1.3x and 2x text, reduced motion, names on buttons and fields. Open: iOS, a real phone, a real screen reader.
- Logging in now returns to the page it was asked from, also when opened by a link (`getting-in.tsx`).
- After R12, on Renz's yes: the 1.7 s entrance of Home when the app opens, the badge turning to the name after a log-in, only Clear all in the PRD, `@expo/vector-icons` removed. Seen on web and emulator.
- Branch `redesign/arena`: on GitHub up to R12 with the two motions (`82acd23`); `main` is at `cc954fa`.
- Hosted has 70 of 71 migrations (`20261230190000_no_early_entries` is local only); its functions, rights, columns, policies and triggers match local. The older app on `main` was not tested against it.

## FIRST
Run `git status; git log --oneline -5`. If the branch is ahead of GitHub, ask Renz about the push first.

## Next, each with its own yes, in this order
1. Commit and push the fixes for the Home cube, if that is not done: a tap closed the app on phones (seen fixed on Renz's phone), one tap could show a name twice, the open name shook, your own tile had no photo. Then the changes after it: no adding to a later round before it starts (push its migration too), Settings with "Add account" and a feedback row, no "Sign out other devices".
2. Renz tries the app on a real phone (Expo Go), then iOS if there is a device.
3. Delete the hosted test accounts (permanent; section 12 names them).
4. Terms and Privacy texts.
5. Merge `redesign/arena` into `main`.

## Working notes
- Testing without real data, small screens and the web text helper: `docs/redesign-handoff.md`.
- Do not run typecheck, lint or the first Metro bundle beside the emulator: the laptop runs out of memory.
- `.env` points to HOSTED: override the URL and key for the test command only.
- Read density (420), font scale (1.15) and the animation scales back before closing the emulator.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
