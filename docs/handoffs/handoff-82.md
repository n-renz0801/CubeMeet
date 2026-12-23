# CubeMeet handoff 82 (23 Dec 2026, holds session 85)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (sections 9.1 and 10).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
Session 85 built the feedback screen, removed the Home tab (Cubemeets is now `/`) and moved every unfinished feature to PRD section 21 (Future updates). All pushed. The Cubemeet page redesign is UNCOMMITTED on purpose (files in the status file): never stage, replace or discard it without asking.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: the owner chooses
- Finish the Cubemeet page redesign. Ask what is left, then ask to see the files and `git diff` before touching them.
- Or decide the gap: deleting a community also deletes its concluded Cubemeets and their records (decisions section 10). Recommended: keep them and make them independent (new migration, pgTAP tests).

Do not start anything in PRD section 21 unless he asks.

## Working notes
- Renz answers short; one tappable question at a time. Give an opinion before offering to build.
- Give files as downloads with a new prefix (session 86: `s86-`). Make sure he has downloaded them before the run command.
- Scripted edits: guarded `.ps1` that writes only when every needle matches. Quote paths with `(tabs)` in PowerShell.
- `src\app\(auth)\help.tsx` already uses `/help`, so a later Help screen needs another route or builds on it.
