# CubeMeet handoff 76 (21 Dec 2026, holds session 79)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build. Older handoffs and `docs/archive/` are history.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (last bullets: Phase 8 plan, 8b results, 8c screens, 8c rest, 8d).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17, React Compiler ON) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: pushed up to `658789e` (podium), then the handoff 76 docs commit, which also commits `supabase/migrations/20261221235000_reset_solves.sql`. Only the untracked `a.out` stays out.
- Hosted migrations match through `20261221233000`. Local also has `20261221235000` (reset functions), which is NOT on hosted, has NO tests and has no regenerated types.
- 8c is finished: Round screen, entry sheet, add and remove people, live updates (Realtime), event podium on the Rounds screen of an ended event. Android emulator checked for everything except live updates (skipped by the owner). iOS, web, a non-organizer participant and live updates are not checked.
- 8d decided (no notifications), frames approved, database part written but untested. Details: decisions section 9, bullet "Phase 8 slice 8d".

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next
1. pgTAP tests for `reset_person_solves` and `reset_round_solves` in a new file `supabase/tests/round_resets.test.sql` (copy the fixture style of `supabase/tests/round_solves.test.sql`: ask Renz for lines 40 to 130 and 455 to 505 of it with one clipboard command; users are Alice, Bob and so on with fixed uuids, `set_config('test.meet', ...)`, rounds from `public.add_round`, `request.jwt.claims` switches the caller, tests end with `select * from finish(); rollback;`). Cover: anon cannot execute; a participant who is not an organizer is refused (`cubemeet_not_found`); a draft or concluded Cubemeet; an ended event (`event_ended`); `not_in_round`; a person's solves are deleted and the entry stays; other people's solves stay; the whole round is emptied and entries stay; a Completed round can be reset. Run `npx supabase test db`, then hosted dry-run, push, regenerate types (command in `CLAUDE.md`).
2. 8d client, frames in the decisions bullet: Save correction confirmation on Completed rounds, Reset this person's solves (entry sheet), format and reopen confirmations (Edit round sheet), Reset round (Round screen, dialog like `remove-round-dialog.tsx`). New API functions go in `round-entries-api.ts` (same `EntryResult` and message pattern).
3. Then 8e (timer with inspection, see the Phase 8 plan bullet).

## Working notes
- Renz answers short; one tappable question at a time.
- The repo is readable at `https://github.com/n-renz0801/CubeMeet.git` (pushed work only). In session 78 Claude cloned it and ran `npm ci`, `npx tsc --noEmit` and `npx eslint` there before sending files; session 79 did not and only had pasted files, so files went out unchecked and Renz's `tsc` and lint were the check.
- Reload data by calling a load function directly. A dummy `void counter;` dependency did not reload (likely the React Compiler).
- File cards use a prefix new to the session (session 80: `s80-`). New files: `Test-Path`, then `Move-Item`. Edits: guarded `.ps1` (pattern in `CLAUDE.md`), then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push on its own.
- Realtime facts (checked in the Supabase docs): row level security is not applied to DELETE events, and a DELETE filtered on a non-key column never arrives. `round-live.ts` is built around that.
- Existing building blocks: `BottomSheet` (`rounds-parts.tsx`), `PillButton` (`cubemeet-parts.tsx`), `DestructivePill` and `ManagePhase` (`manage-cubemeet-dialog.tsx`), dialog shell in `remove-round-dialog.tsx`, `StateBlock` (`friends-screen.tsx`), `Button` (its `icon` prop type has not been seen).
- Text to update later in the PRD: 8.3 (no round notifications), 9.9 to 9.12 (no notifications in 8d), 9.5 (averages are rounded), 9.2 and 9.6 (Best of 5, penalties), 7 and 11.3 ("17 official events"). Status and decisions files are over size: fold old lines into `docs/archive/`.
