# CubeMeet handoff 73 (21 Dec 2026, holds session 76)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT design pictures. Read from `/mnt/user-data/uploads` before asking Renz for anything. When you need a file, give him a PowerShell command that copies it to the clipboard and tell him to paste into the CHAT:
`$files = @("p1","p2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`
Older handoffs and `docs/archive/` are history. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md` (rules, UI rules, delivery pattern, STANDING BRIEF), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, Docker, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: pushed up to `22d4593` (then the handoff commit); only the untracked `a.out` stays out (never commit it). No new migration this session (last: `20261221200000`).
- Switch account is finished and recorded in PRD section 15 and decisions section 9. Android emulator checks passed. iOS and web not checked (web switching is deferred).
- Code: `src/features/auth/account-store.ts`, `account-switch.ts`, `accounts-sheet.tsx`; `auth-provider.tsx` saves every session.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next
Phase 8 onward, see `docs/ROADMAP.md` (ask for the Phase 8 section). The Podium waits for solves. Phase 5 slices 4 and 5 stay postponed. Later code must extend `set_my_events`, `remove_cubemeet_event`, `remove_participant_event`, `remove_round` and `delete_cubemeet` for round assignments and solves.

## Rules added by account switching
- Never call `signOut` to switch. Never pass an untested saved session to the main client's `setSession` (a revoked one can sign out the current account); `account-switch.ts` tests it on a temporary client.
- A new screen that keeps loaded data and stays mounted must reset when the account changes (key it by user id, as the Cubemeets and Communities tabs do).

## Small open items (not requested)
- A saved account that still works is removed by switching to it and logging out.
- Status and decisions files are over size: fold old Done lines into `docs/archive/` with a guarded patch.
- Never reported on screen: 6c, 6d, 7b, the final Cubemeets tab card (mentioned already, do not push).
- Tab card shows "In person" or "Online", not the venue. Set Clock `is_active` false in July 2027. PRD "17 official events" (sections 7, 11.3) is out of date.

## Working notes
- Renz answers short: ask for exact lines, name the exact command, check `git log`. One tappable question at a time.
- File cards get a new session prefix (`s77-`). New files: `Test-Path`, then `Move-Item`. Edits: all-or-nothing `.ps1` (each needle exactly once, CRLF kept, prints OK or SKIPPED); run `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`, then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- `Edit-One` is not loaded in a fresh console: give a self-contained one-line replacement if it is missing.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command.
- Types: `$typesOut = npx supabase gen types 2>$null; [IO.File]::WriteAllText("$PWD\src\types\database.types.ts", ((($typesOut) -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding($false)))`.
- Hosted: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`, then without; `TransportError`: run again.
- Spacing is rem based; cards use `CARD_SHADOW`; outline icons beside regular text, filled beside bold.
