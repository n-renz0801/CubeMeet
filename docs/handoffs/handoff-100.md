# CubeMeet handoff 100 (30 Dec 2026): step R9b, records, members and inviting of a community

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12 (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 7

## State
- R1 to R8 are committed. R9 is split in three (Renz, 30 Dec 2026). R9a is built and checked: the communities list, search and the community page (7.1 to 7.8, 7.10).
- Eighteen migrations are on local and NOT on hosted (`20261228100000` to `20261230160000`). Pushing needs its own yes.

## FIRST
Run `git status; git log --oneline -5`. If R9a is still uncommitted, ask Renz about that commit first.

## This session: R9b (no migration)
- 7.9 Records with the switch Single and Average: `/community-records`, today the old look around `community-records.tsx`.
- 7.11 Members: `/community-members`, today the old look in `community-members-screen.tsx`. Members see the list without the buttons.
- 7.12 Invite: a sheet on the members page. The plus-person button of the community page opens `/invite-people` until then.

Done when: the screens match Figma on Android and web; typecheck, lint and prettier pass; docs updated.

## After it: R9c
7.13 to 7.18: new, edit, Manage (`/community-manage` is a plain list until then), who can join, hand over, delete. D14 is a migration: explain it and wait for the yes.

## Working notes
- Two motions of the design are not built, no step names them: the shorter 1.7 s entrance of Home on later openings, and the badge turning away after a log-in. Ask Renz if they want them.
- Do not run typecheck and lint beside the emulator and Metro: the laptop runs out of memory. Metro on the web also died after about 25 page loads: restart it in between.
- If `adb` stops answering, the emulator froze: stop it, start it again, read density (420) and font scale (1.15) back.
- `adb reverse --remove` does not cut an open connection. To test "no connection", replace `window.fetch` on the web.
- With the keyboard open the log-in card moves up: look before tapping the password field.
- Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
