# CubeMeet handoff 85 (28 Dec 2026): step R2, the shared parts

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma, simpler rules for rounds) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md`, above all "The look in code (R1)" and the testing part
3. `docs/SCREENS.md`: "How to use this file", "Look" and 9.12 to 9.14
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: sections 1 and 2

## State
- R1 is done: fonts, 34 text styles, corners, 41 icons (`Icon`), logo, app icon, Android layers, favicon and cobalt splash. Renz approved all of it (app icon and splash as pictures; not seen on a device).
- Only fonts, logo and app icon show in the app so far. No screen uses the new text styles, corners, `Icon` or `Title`.
- Database unchanged. R2 does not touch it.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. The R1 commit should be on top; it is not pushed.

## This session: R2 only, the shared parts
Figma file `j4FYGHgxLstw6N59S7Q5UN` (read only, change nothing), page "Components" and screens 9.12 to 9.14. Build them in `src/components/ui`, one group at a time, Renz looks at each:
1. Stage and sheet: the cobalt stage, the white sheet with 34 px corners over it, and the small stage.
2. The floating pill with four icons, as a part only. The Home route and the move of the Cubemeets list belong to the step of those screens.
3. Buttons, rows, switches.
4. Questions (dialogs), empty and error states.

Reuse what works in today's `Screen`, `Sheet`, dialogs, pull to refresh and discard questions; change how it looks, not what it does. Old screens must keep working while old and new parts live side by side.

Done when: each part matches Figma, fits at 360 wide with 1.3x text, and typecheck, lint and prettier pass.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-86.md` for R3a (needs a yes for D1, D2, D5, D6, D13), ask Renz about the commit. Do not start R3a.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`.
- To look at parts on the emulator, a temporary route under `src/app` works well; delete it afterwards. Put density and font scale (420 and 1.15) back BEFORE closing the emulator, and read them back.
