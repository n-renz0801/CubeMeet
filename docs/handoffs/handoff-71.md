# CubeMeet handoff 71 (21 Dec 2026, holds session 74)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT design pictures. Read from `/mnt/user-data/uploads` before asking Renz for anything. When you need a file, give him a PowerShell command that copies it to the clipboard and tell him to paste into the CHAT:
`$files = @("p1","p2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`
Older handoffs and `docs/archive/` are history; do not read them unless a decision cannot be found. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md` (rules, UI rules, delivery pattern, STANDING BRIEF), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (newest bullets: 7a events, 7b rounds, Cubemeets tab redesign, 7c event registration). Do not re-ask approved rules.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, Docker, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: pushed through `b1d6d86`, then a docs commit for this handoff. Only the untracked `a.out` stays out (never commit it). Local and hosted migrations match through `20261221160000`. 1004 pgTAP tests, 26 files.
- 7c part 1 DONE (database, client, notification rows); Android emulator checks reported passed.
- Not reported on screen: 6c, 6d, 7b and the final Cubemeets tab card. Renz later wrote "all emulator checks passed" about the 7c checks; whether that covered these older ones was not asked. Mention once, do not push.
- Postponed on purpose: Phase 5 slices 4 and 5 (screens 21 to 24).

## FIRST
Ask for `git status; git log --oneline -5` as one command. Then start 7c part 2 (design already approved).

## Next: slice 7c part 2 (approved, nothing in the repo yet)
Database first, new migration `20261221180000_participant_events.sql`:
- Notification type `removed_from_event` (re-add `notifications_type_valid` with the full list from `20261221160000`).
- `remove_participant_event(p_cubemeet_id uuid, p_profile_id uuid, p_code text)`, security definer: same checks and errors as `remove_participant` (`20261219250000`), plus `event_not_found`; deletes from `cubemeet_event_registrations`; notifies that person (no actor, `event_code` set).
- `list_cubemeet_participants` (`20261219230000`): drop and recreate with `event_codes text[]` and `event_names text[]` in catalog order, same grants.
- New pgTAP file (copy the organizer setup from `supabase\tests\remove_participant.test.sql`; style from `cubemeet_event_registrations.test.sql`). Then types, commit, push, `db push --dry-run`, `db push`.

Client:
- `participants-api.ts`: map the two new columns.
- `participants-screen.tsx`: `EventIcon` (`event-icon.tsx`) row under each person; `PersonRow` is in `organizer-parts.tsx` (also used by Organizers, so add an optional prop). Add the events to its spoken label.
- The red remove button opens a sheet (copy `event-picker-sheet.tsx` shell) with the person's events, each with a remove control and a confirmation inside the sheet, plus "Remove from Cubemeet" (existing `remove-participant-dialog.tsx`; avoid two modals open at once). No events: the dialog opens directly. Rights: existing `canRemove`.
- `remove-participant-api.ts`: add the new call.
- Notification row: `removed_from_event`, "You were removed from <event> in <Cubemeet>"; add to `CUBEMEET_TYPES` and the no-actor case in `notification-row.tsx` (`describe` already takes `eventName`).

Later: 7d End Event, reopen and podium (PRD 7.4); phases 8 to 13 in `docs/ROADMAP.md`. Later code must extend `set_my_events`, `remove_cubemeet_event`, `remove_participant_event`, `remove_round` and `delete_cubemeet` for round assignments and solves.

## Small open items (not requested)
- Status and decisions files are over size: fold old Done lines into `docs/archive/` with a guarded patch.
- Tab card shows "In person" or "Online", not the venue.
- Clock: set `is_active` false in July 2027. PRD "17 official events" (sections 7, 11.3) is out of date (FTO from 2 Jan 2027).

## Working notes
- Renz answers short: ask for exact lines, name the exact command, check `git log` (he often commits before reporting). One tappable question at a time; give a recommendation with reasons.
- File cards get a new session prefix (`s75-`). New files: one block that checks `Test-Path`, then `Move-Item`. Edits: all-or-nothing `.ps1` (each needle exactly once, CRLF kept, prints OK or SKIPPED); run `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`, then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command.
- Types: `$typesOut = npx supabase gen types 2>$null; [IO.File]::WriteAllText("$PWD\src\types\database.types.ts", ((($typesOut) -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding($false)))`
- Hosted: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`, then without `--dry-run`; `TransportError`: run again.
- Spacing is rem based (use px values where size matters); cards use `CARD_SHADOW`; outline icons beside regular text, filled beside bold.
