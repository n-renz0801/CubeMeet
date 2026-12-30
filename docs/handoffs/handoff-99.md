# CubeMeet handoff 99 (30 Dec 2026): step R9, communities

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 7, D14 in "Database work" and "Rules the pictures do not show"

## State
- R1 to R8a are committed. R8b is built and checked: the intro, "Nice to meet you" and the outro into Home. Getting in is complete.
- Eighteen migrations are on local and NOT on hosted (`20261228100000` to `20261230160000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R8b is still uncommitted, ask Renz about that commit first.

## This session: R9
- Page 7: the communities list and page, members, records, Manage, making and deleting one. It is a big page: propose a split into two or three parts first.
- D14 (deleting a community keeps its finished Cubemeets, without a community) is a migration: explain it and wait for the yes.

Done when: the screens match Figma on Android and web; tests, typecheck, lint and prettier pass; docs updated.

## Working notes
- Two motions of the design are not built, no step names them: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Ask Renz if they want them.
- At 1.3x text on 360 wide, the sentence under "Check your email" is cut on its second line (from R8a).
- Do not run typecheck and lint beside the emulator and Metro: the laptop runs out of memory. Stop those first.
- A simulated Enter key (`input keyevent 66`) closes the keyboard; tap the button instead.
- Record moves with `adb shell screenrecord` and cut frames with Python's cv2.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
