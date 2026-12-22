# CubeMeet handoff 78 (21 Dec 2026, holds session 81)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (last two bullets: Phase 9).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17, React Compiler ON) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Phase 9: 9a (database) and 9b (rule setting, live standing and marking) done; owner said "all is good".
- 1343 pgTAP tests expected (1335 seen passing, plus 8 for the standing; the last output was not shown).
- Hosted migrations seen through `20261221235500`; check that `235600` and `235700` are pushed.
- UNCOMMITTED on purpose: `cubemeet-screen.tsx`, `events-card.tsx`, `my-events.tsx`, `registration-card.tsx` (Cubemeet page redesign). Never stage, replace or discard without asking. `a.out` stays untracked.

## FIRST
Ask for `git status; git log --oneline -5; npx supabase migration list --remote=nkajmynmcusknfmgwlgj` as one command.

## Next: slice 9c, review and confirm advancement
- The database is ready: `list_round_advancement(p_round_id)` and `confirm_advancement(p_round_id, p_profile_ids)` (errors `round_not_completed`, `no_next_round`, `not_in_round`, `invalid_list`, `event_ended`).
- Build the approved frames (decisions, "Phase 9 plan"), the `advanced_to_round` notification row ("You advanced to Round N", new column `notifications.round_number`), and on a confirmed Completed round mark `suggested` rows instead of `qualifies`.

## Working notes
- Renz answers short; one tappable question at a time. When he asks for an opinion, give it before offering to build.
- Session 81 had no network or Postgres in the sandbox: he zipped files (`Compress-Archive -Path src -DestinationPath "$env:USERPROFILE\Downloads\<name>.zip" -Force`; same for `supabase\migrations, supabase\tests`), and ran tests, `tsc` and lint himself. GitHub blocked automated reading.
- File cards use a prefix new to the session (session 82: `s82-`).
- The first hosted Supabase call often fails with `TransportError`; run it again.
- Realtime does not fire for round rule or status changes; the Round screen reads them again on focus.
- PRD text still to update: 8.1 and 8.3 (notifications, automatic reassignment), 9.7 (live ranks), 9.5 (rounding), 9.2 and 9.6 (Best of 5), 7 and 11.3 ("17 official events"). Status and decisions files are over size: fold old lines into `docs/archive/`.
