# CubeMeet handoff 74 (21 Dec 2026, holds session 77)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT design pictures. Read from `/mnt/user-data/uploads` before asking Renz for anything. When you need a file, give him a PowerShell command that copies it to the clipboard and tell him to paste into the CHAT:
`$files = @("p1","p2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`
Older handoffs and `docs/archive/` are history. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md` (rules, UI rules, delivery pattern, STANDING BRIEF), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (the last three bullets: switch account, Phase 8 plan and slice 8a, slice 8b).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, Docker, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: pushed up to `8b5fb63` (slice 8a). The handoff commit holds slice 8b files and the docs; only the untracked `a.out` stays out (never commit it).
- 8a (database only, on hosted, types regenerated, 123 pgTAP tests): `bo5` format, tables `cubemeet_round_entries` and `cubemeet_solves`, triggers that fill round 1, `save_solve`, `delete_solve`, `add_round_entry`, `remove_round_entry`. Cascades delete entries and solves, so the old removal functions needed no change.
- 8b (database only): `supabase/migrations/20261221230000_round_results.sql` (`list_round_results`) and `supabase/tests/round_results.test.sql`. LOCAL tests pass (30 files, 1266 tests). NOT yet on hosted, types NOT yet regenerated.
- No client code exists for Phase 8 yet.

## FIRST
1. Ask for `git status; git log --oneline -5` as one command.
2. Finish 8b if not done: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` (expect only `20261221230000_round_results.sql`; `TransportError`: run again), then without `--dry-run`, then `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`, then regenerate types (command below), `npx tsc --noEmit`, `npx expo lint`, check `git diff --stat` shows only added lines, commit `src/types/database.types.ts`, push.

## Next: slice 8c, solve entry and round results screens (rules in decisions section 9)
Ask Renz one question at a time, then list frames in chat (no picture), then build. Suggested frames: a Round screen reached from the Rounds screen (route idea `/cubemeet-round?id=&round=`): gradient header, ranked results list from `list_round_results` (rank, name, avatar, attempts, single, average, blank average when incomplete, a DNF label), live for everyone; an entry sheet for one person (attempt slots 1 to N from the format, time input in hundredths, penalty None or +2, DNF, and DNS for organizers only; edit and delete per attempt); a roster action for organizers (`add_round_entry`, `remove_round_entry`, with the PRD 8.3 confirmation and the wording that removing deletes the solves). Questions to settle first: how time is typed (digits fill from the right, for example 1234 becomes 12.34), where the list of people comes from for entry, who sees the organizer actions, and whether entries notify people (PRD 8.3 says yes, 8a has none).
Client rules to remember: errors arrive as P0001 codes. `save_solve` and `delete_solve`: `not_signed_in`, `round_not_found`, `cubemeet_not_found` (not registered and not an organizer), `invalid_status` (Cubemeet not Upcoming or Ongoing), `event_ended`, `round_not_open` (participant, round not Ongoing), `not_in_round`, `invalid_attempt`, `invalid_kind`, `invalid_time`, `invalid_penalty`, `not_allowed` (DNS), `solve_not_found`. `add_round_entry` and `remove_round_entry`: also `not_registered_for_event` (add only). Time is hundredths (1 to 8639999); a DNF or DNS has no time. Reading uses the tables directly under RLS (`cubemeet_round_entries`, `cubemeet_solves`) or `list_round_results`.
Then: 8d corrections (confirmations and notifications for edits after Completed, reset of a person or a round, round reopen, PRD 9.11 confirmation when the format changes after solves exist, `change_round_format` has none yet), 8e timer with inspection (15 s +2, 17 s DNF, warnings at 8 s and 12 s; verified against the WCA of 1 Apr 2026). The event podium (7d, End Event) can now be built from `list_round_results` of the last round. Phase 5 slices 4 and 5 stay postponed. FMC and Multi-Blind solve entry wait (owner: timed events first).

## Rules (still valid from handoff 73)
- Never call `signOut` to switch accounts. Never pass an untested saved session to the main client's `setSession`.
- A new screen that keeps loaded data and stays mounted must reset when the account changes (key it by user id).
- Rights helpers: `use-removal-rights.ts` (`canManage`) is reused by events and rounds screens.

## Small open items (not requested)
- PRD text to update: 9.5 (averages are rounded), 9.2 and 9.6 (Best of 5, penalties), sections 7 and 11.3 ("17 official events", FTO from 2 Jan 2027, set Clock `is_active` false in July 2027).
- Status and decisions files are over size: fold old Done lines into `docs/archive/` with a guarded patch.
- Never seen on screen: 6c, 6d, 7b rounds screens, the final Cubemeets tab card, iOS and web for most things.
- A saved account that still works is removed by switching to it and logging out. Tab card shows "In person" or "Online", not the venue.

## Working notes
- Renz answers short: ask for exact lines, name the exact command, check `git log`. One tappable question at a time.
- File cards get a new session prefix (`s78-`). ALWAYS send the file card with SendUserFile before giving the move command (in session 77 one was forgotten once). New files: `Test-Path`, then `Move-Item`. Edits: all-or-nothing `.ps1` (each needle exactly once, CRLF kept, prints OK or SKIPPED); run `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`, then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- Database slice routine that worked: rules into the decisions file first, migration file card, `npx supabase migration up`, pgTAP test file (copy the style of `supabase/tests/round_solves.test.sql`: users inserted as the owner, `set local role authenticated`, `set_config('request.jwt.claims', ...)`, count assertions with grep and set `plan(N)`), `npx supabase test db`, hosted dry run, push, `migration list`, types, tsc, lint, commit, push.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5` (plain commit message, no trailers); push as its own command.
- Types: `$typesOut = npx supabase gen types 2>$null; [IO.File]::WriteAllText("$PWD\src\types\database.types.ts", ((($typesOut) -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding($false)))`.
- Spacing is rem based; cards use `CARD_SHADOW`; outline icons beside regular text, filled beside bold.
