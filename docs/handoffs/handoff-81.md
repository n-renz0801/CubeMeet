# CubeMeet handoff 81 (23 Dec 2026, holds session 84)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), not the app source. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (sections 5 and 9.10).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, hosted project `nkajmynmcusknfmgwlgj`.

## State
Session 84 finished community records, account deletion (with a redesigned Settings) and the feedback database. All on hosted; 1415 pgTAP tests pass. The Cubemeet page redesign is UNCOMMITTED on purpose (files in the status file): never stage, replace or discard it without asking.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: the feedback screen
Settings gets a Support section (Feedback row now, Help row later). Screen: category, title, description, optional details, up to 3 screenshots, then a confirmation with reference number, category and title. Call `submit_feedback` (types exist). Errors: `invalid_*`, `rate_limited`, `not_signed_in`. Add a route, so restart Expo with `-c` before `tsc`.
Ask for one clipboard command with `src\features\auth\settings.tsx`, `src\features\auth\avatar-api.ts`, `src\lib\read-bytes*`, `src\components\ui\gradient-screen.tsx` and `src\app\delete-account.tsx`.
Reuse `GradientScreen`, `SheetHeading`, `CARD_SHADOW`, `TextField`, `Button`. Images: follow `avatar-api.ts` (no square crop), upload with `upsert: false` to bucket `feedback`, lowercase random names; the app can only upload, not read or delete.
Then the Help screen: ask the owner for the contact email.

## Working notes
- Renz answers short; one tappable question at a time. Give an opinion before offering to build.
- Give files as downloads with a new prefix (session 85: `s85-`). Make sure he has downloaded them before the run command.
- In JSX, a `\u2019` escape inside a plain quoted attribute prints as typed: wrap it in braces.
- Scripted edits: guarded `.ps1` or one-liner that writes only when every needle matches.
- Settings file is `supabase\config.jsonc`. The emulator uses the hosted database.
