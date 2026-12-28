# CubeMeet handoff 86 (28 Dec 2026): step R3a, rounds that finish by themselves

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma, simpler rules for rounds) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: "Database work" (D1, D2, D5, D6, D13), "Rules the pictures do not show" and 4.1 to 4.19
3. `docs/DECISIONS_AND_OPEN_ITEMS.md`: the rules on round status, end of an event, rights and scrambles
4. `docs/ARCHITECTURE.md`: only the pattern for migrations

## State
- R1 (look) and R2 (shared parts) are done. Renz approved every group of R2 in pictures. No screen is rebuilt yet; old screens already show the restyled parts.
- Database unchanged. Hosted is up to date through `20261226120000`.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. The R2 commit should be on top.

## This session: R3a only, database and tests
1. D1: a round finishes by itself with its last time, and is live again when a time is deleted or reset before the next round starts. Never with nobody in it.
2. D2: the last round's finish ends the event; adding a round, or a latecomer in a one-round event, opens it again.
3. D5: everyone in the Cubemeet may enter and fix times in finished rounds and ended events, until the Cubemeet is finished.
4. D6: a latecomer opens a finished Round 1 again if the next round has not started.
5. D13: anyone in the Cubemeet sees the scramble of the attempt they open, once the round has started.

Renz said yes to all five on 28 Dec 2026, for building and testing on the LOCAL database: do not ask again per item. Ask only if something comes up that these rules do not cover. Read today's functions first. New migrations only, never edit an applied one. Each item gets pgTAP tests. Regenerate the types if a signature changes.

The old round screens still have Complete, Reopen and End Event by hand. Check that they keep working, or say what changes for people until R4.

Done when: `npx supabase test db`, typecheck, lint and prettier pass locally, and an old round screen was tried against the local database. Pushing to hosted needs its own yes.

## At the end
Update the status file, delete finished **NEW** marks and the old half of those rules, write `handoff-87.md` for R3b (D3, D4, D7, D8), ask Renz about the commit. Do not start R3b.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- While the local database runs, look at the old screens behind a login once: nobody has seen them with the R2 parts yet.
- For the first screen with a cobalt stage (R4): the cube picture is only in Figma. Ask Renz before exporting it.
