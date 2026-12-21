# CubeMeet handoff 75 (21 Dec 2026, holds session 78)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build. Older handoffs and `docs/archive/` are history.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (last bullets: Phase 8 plan, 8b results, 8c screens).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17, React Compiler ON) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: pushed up to `5881e08`, then the handoff 75 docs commit. Only the untracked `a.out` stays out.
- Hosted and local migrations match through `20261221230000`; types regenerated.
- 8c parts 1 and 2 built: `src/app/cubemeet-round.tsx`, `round-screen.tsx`, `round-results-api.ts`, `entry-sheet.tsx`, `solves-api.ts` (in `src/features/cubemeets/`). Android emulator "all good"; iOS, web and the non-organizer participant view not checked.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next
1. Add people and remove from round (frames approved): registered people come from `list_cubemeet_participants` (`event_codes`) minus those in `list_round_results`; `add_round_entry`, `remove_round_entry`; Remove sits in the entry sheet with a confirmation that their solves are deleted. No notifications.
2. Live updates: `cubemeet_solves` and `cubemeet_round_entries` are not in the `supabase_realtime` publication (only `notifications` is); needs a migration. Client pattern: `notifications-provider.tsx`. The Round screen's `load()` rereads everything.
3. Event podium from the last round's `list_round_results`.
4. Then 8d (corrections) and 8e (timer with inspection), see the Phase 8 plan bullet.

## Working notes
- Renz answers short; one tappable question at a time.
- The repo is readable at `https://github.com/n-renz0801/CubeMeet.git`. In session 78 Claude cloned it, ran `npm ci`, `npx tsc --noEmit` and `npx eslint` there before sending files. It shows only pushed work.
- Reload data by calling a load function directly. A dummy `void counter;` dependency did not reload (likely the React Compiler).
- File cards use a prefix new to the session (session 79: `s79-`). New files: `Test-Path`, then `Move-Item`. Edits: guarded `.ps1`, then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push on its own.
- Text to update later in the PRD: 8.3 (no round notifications), 9.5 (averages are rounded), 9.2 and 9.6 (Best of 5, penalties), 7 and 11.3 ("17 official events"). Status and decisions files are over size: fold old lines into `docs/archive/`.
