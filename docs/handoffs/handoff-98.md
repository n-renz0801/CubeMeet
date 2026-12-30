# CubeMeet handoff 98 (30 Dec 2026): step R8b, the intro and the outro

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: 1.6, 10.1 to 10.10 and "Rules the pictures do not show"

## State
- R1 to R7b are committed. R8a is built and checked: the first screen and everything on the badge (1.1 to 1.5, 1.7 to 1.15).
- Eighteen migrations are on local and NOT on hosted (`20261228100000` to `20261230160000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R8a is still uncommitted, ask Renz about that commit first.

## This session: R8b
- The intro (4.5 s) before the first screen, only for people who are not logged in. Today the first screen just fades in.
- 1.6 "Nice to meet you" after the right code, and the outro into Home. Today a new account goes straight to Home.
- No database work.

Done when: both match Figma and the preview on Android and web, with reduced motion too; tests, typecheck, lint and prettier pass; docs updated.

## Working notes
- Everything is in `src/features/auth/getting-in`. `getting-in.tsx` holds the steps, the four times (enter, username, turn, code) in seconds and `leave()`, where the outro has to start. `motion.ts` has the lengths and curves, `layout.ts` every position.
- Going back plays the same time in reverse. More than one move at once, and reduced motion, use one short fade.
- The moving preview is `docs/design/onboarding-2.html` (its tagline is an old one). Read numbers from there.
- On web a hidden overflow is scrolled by the field in focus: the badge uses `clip`.
- Android reads reduced motion from `transition_animation_scale`. A simulated Enter key (`input keyevent 66`) closes the keyboard; tap the button instead.
- Record moves with `adb shell screenrecord` and cut frames with Python's cv2.
- After a "Forgot username" test delete its row in `account_email_sends`, or a database test fails.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
