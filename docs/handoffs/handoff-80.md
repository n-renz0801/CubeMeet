# CubeMeet handoff 80 (23 Dec 2026, holds session 83)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9.9 for records).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
Slices 12a and 12b are done and on hosted. 1383 pgTAP tests pass. The Cubemeet page redesign is UNCOMMITTED on purpose (files in the status file): never stage, replace or discard it without asking.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: slice 12c (owner: start it)
Community records on the community page. The function `list_community_records(p_community_id)` and its types exist; no migration should be needed. Reuse `src/features/records` (`formatRecordTime`, the row and heading style in `profile-records.tsx`) and `EventIcon`. Ask for one clipboard command with `src\features\communities\community-detail.tsx`, `src\app\communities\[id].tsx` (use `-LiteralPath`), and both files in `src\features\records`.

## Working notes
- Renz answers short; one tappable question at a time. Give an opinion before offering to build.
- Give files as downloads with a new prefix (session 84: `s84-`). Make sure he has downloaded them before the run command.
- Scripted edits: guarded `.ps1` that writes only when every needle matches.
- The emulator uses the hosted database.
