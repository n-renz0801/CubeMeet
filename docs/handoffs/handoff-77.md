# CubeMeet handoff 77 (21 Dec 2026, holds session 80)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build. Older handoffs and `docs/archive/` are history.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (last bullets: Phase 8 plan to 8e).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17, React Compiler ON) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Phase 8 is built (8a to 8e). Pushed up to `1b8f25c`, then this handoff's docs commit. Hosted migrations match through `20261221235000`. 1295 pgTAP tests pass.
- UNCOMMITTED on purpose: `cubemeet-screen.tsx` (a Cubemeet page redesign, origin not recorded; owner: "leave it uncommitted for now"). Never stage, replace or discard it without asking. A file built from a clone does not contain it. `a.out` stays untracked.
- Not checked: see "Not verified" in the status file (live updates, iOS, web, non-organizer participant, vibration, screen reader on the timer).

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next
1. Ask what to do with the uncommitted redesign (commit after lint and a look on screen, or keep it aside).
2. Phase 9, qualification and advancement: read its PRD section, list the database changes and frames, get approval, then build.

## Working notes
- Renz answers short; one tappable question at a time. If he says he cannot see the frames, draw them with the inline visualizer (session 80 did).
- The repo is readable at `https://github.com/n-renz0801/CubeMeet.git` (pushed work only). Session 80 cloned it, ran `npm ci`, prettier, `npx tsc --noEmit` and `npx expo lint` before sending files, and ran the pgTAP tests on a plain Postgres with a stub `auth` and `storage` (two older tests fail there only because of the stub). This worked well.
- File cards use a prefix new to the session (session 81: `s81-`). Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push on its own.
- The first hosted Supabase call often fails with `TransportError`; run it again.
- Reload data by calling a load function directly (a dummy effect dependency did not reload).
- Realtime: row level security is not applied to DELETE events, and a DELETE filtered on a non-key column never arrives (`round-live.ts`).
- Text to update in the PRD: 8.3 (no round notifications), 9.9 to 9.12 (no notifications), 9.5 (averages are rounded), 9.2 and 9.6 (Best of 5, penalties), 7 and 11.3 ("17 official events"). Status and decisions files are over size: fold old lines into `docs/archive/`.
