# CubeMeet handoff 79 (22 Dec 2026, holds session 82)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9.7 for scrambles).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17, React Compiler ON) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Phases 9 and 11 are done. Phase 10 (history, disputes, announcements) is deferred. 1367 pgTAP tests pass; hosted is up to date through `20261222110000`.
- UNCOMMITTED on purpose: `cubemeet-screen.tsx`, `events-card.tsx`, `my-events.tsx`, `registration-card.tsx` and untracked `upcoming-signup.tsx` (Cubemeet page redesign). Never stage, replace or discard without asking. `a.out` stays untracked.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: ask the owner
Claude recommended finishing the Cubemeet page redesign (ask for those five files first). Other choices: Phase 12 (records, statistics), Phase 13 (exports, help, final testing), share/QR/cover image.

## Working notes
- Renz answers short; one tappable question at a time. When he asks for an opinion, give it before offering to build. He likes one-tap actions and compact layouts.
- Give scripts and files as downloads with a prefix new to the session (session 83: `s83-`). Make sure he has downloaded them before the run command.
- Scripted edits: guarded `.ps1` that writes only when every needle matches; he runs tests, `tsc` and lint and pastes the output.
- The first hosted Supabase call often fails (`TransportError` or a timeout); run it again.
- The emulator uses the hosted database, so push migrations before he checks a screen.
