# CubeMeet handoff 83 (23 Dec 2026, holds session 86)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (sections 9.1, 9.8 and 10).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
Session 86 added deleting a concluded Cubemeet, finished the Create Cubemeet events and rounds step (advancement, spares, scramble generation at creation) and committed the Cubemeet page redesign. All pushed, hosted up to date, 1438 tests passing. Nothing is uncommitted except the untracked `a.out`.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: the owner chooses
- Check the untested creation cases (status file, "Not verified", first line).
- Or decide the gap: deleting a community also deletes its concluded Cubemeets and their records (decisions section 10). Recommended: keep them and make them independent (new migration, pgTAP tests).

Do not start anything in PRD section 21 unless he asks.

## Working notes
- Renz answers short; one tappable question at a time. Give an opinion before offering to build.
- Give files as downloads with a new prefix (session 87: `s93-`; s86 to s92 are used). Make sure he has downloaded them before the run command.
- Scripted edits: guarded `.ps1` that writes only when every needle matches. Quote paths with `(tabs)` in PowerShell.
- `src\app\(auth)\help.tsx` already uses `/help`, so a later Help screen needs another route or builds on it.
