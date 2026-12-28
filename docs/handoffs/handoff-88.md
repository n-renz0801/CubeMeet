# CubeMeet handoff 88 (28 Dec 2026): step R4a, the live page

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. The full redesign "Arena" (224 screens in Figma) is built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` ("The look in code", "The parts", testing without real data)
3. `docs/SCREENS.md`: page 4, 4.1 to 4.18 and 4.42 to 4.52, "Database work", "Rules the pictures do not show"
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: 9.4 to 9.6

## State
- R1, R2, R3a and R3b are done. R3 is database only: eleven migrations, `20261228100000` to `20261228200000`, on the LOCAL database, NOT on hosted.

## FIRST
Run `git status; git log --oneline -5` on `redesign/arena`. If the R3 files are still uncommitted, ask Renz about that commit first.

## Ask Renz first
Hosted: the new page calls functions that only the local database has. Pushing the eleven migrations needs a yes of its own (dry run first). Until then test against the local database. The push also changes the app people use now: rounds finish by themselves, the last one ends its event.

## This session: R4a only
The live page: events, rounds, the list, who goes on, the Rounds sheet. No new tables.

| Screen | Call |
|---|---|
| 4.10 to 4.14 | `list_round_advancement` (tick `suggested`; places = how many `qualifies`), then `start_next_round(round that ends, people, left out)`. With "All" the button stays on when someone is taken out: send them as left out. Otherwise the number is fixed |
| 4.15 | `undo_round_start(round)`, offered while it has no time |
| 4.16 | when `start_undone` in `list_cubemeet_rounds` is true, ask. "Use new" is `replace_round_scramble(round, 1)`; on `no_spare` make one, `add_round_scrambles`, repeat |
| 4.17, 4.18 | `list_advancement_changes(round)`: empty is no card. Keep is `keep_advancement`, Swap is `confirm_advancement` with the new list; `next_solves` is what it deletes |
| 4.2 | `list_round_records(round)`: `personal` or `community`, `attempt_number` null is the average |

- Errors worth their own words: `next_round_started` (someone was faster), `wrong_count` (a result changed, load the list again), `round_has_times`, `nobody_advances`.
- Everything in an ended event can change until the Cubemeet is finished: do not build "Reopen event".
- Starting or reopening a round by hand (`set_round_status`) still refuses in an ended event. Only the old screens need that.

Done when: the screens match Figma on Android and web, typecheck, lint and prettier pass, and the docs are updated.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-89.md` for R4b, ask Renz about the commit. Do not start R4b.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`. `.env` points at the hosted database.
- Docker Desktop must run for the local database. Log-in also needs `npx supabase functions serve`.
- The cube picture is only in Figma. Ask Renz before exporting it.
