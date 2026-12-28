# CubeMeet handoff 87 (28 Dec 2026): step R3b, starting the next round

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma, simpler rules for rounds) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: "Database work" (D3, D4, D7, D8), "Rules the pictures do not show", 4.2 and 4.10 to 4.18
3. `docs/DECISIONS_AND_OPEN_ITEMS.md`: round status, advancement, records
4. `docs/ARCHITECTURE.md`: only the pattern for migrations

## State
- R1, R2 and R3a are done. R3a is database only: `20261228100000` to `20261228140000` (D5, D1, D2, D6, D13), on the LOCAL database, NOT on hosted.
- Rounds finish through triggers on solves and round entries. They call `cubemeet_round_done`, `cubemeet_finish_round`, `cubemeet_revive_round` and `cubemeet_finish_event`: reuse these.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. The R3a commit should be on top; if its files are still uncommitted, ask Renz about that commit first.

## Ask Renz first, one at a time
1. The yes for D3, D4, D7 and D8 on the local database.
2. In an ended event the database still refuses: another format, who goes on, adding or removing a person by hand, removing the round, redoing or replacing a scramble. The old screens have "Reopen event" for this; the new design has no such button. Recommendation: allow all of them until the Cubemeet is finished, in this step.

## This session: R3b only, database and tests
1. D3: start the next round in one step: close this round if someone was not done, save the list, start.
2. D4: undo that start while the new round has no time, then use a new first scramble (a spare, or one the phone makes).
3. D7: know that the list no longer fits after a changed result, and remember "Keep".
4. D8: PR and crown marks for the round on screen.

D3 and D4 check the status again inside the function, with the round locked: another organizer may have been faster. New migrations only, pgTAP tests per item, types regenerated.

Done when: `npx supabase test db`, typecheck, lint and prettier pass, and the old round screens still work against the local database.

## What R3a changes in the old app, until R4
- Completing the last round ends the event at once. "End Event" is only needed after "Reopen event".
- To change the last round in an ended event, press "Reopen event" first.
- Old screens do not yet let participants fix times in finished rounds, nor join an ended one-round event. The database allows both.
- Rounds and events that were already done before the migration are not finished for you.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-88.md` for R4a, ask Renz about the commit. Do not start R4a.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push; pushing to hosted needs its own yes. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- R4: the cube picture is only in Figma. Ask Renz before exporting it.
