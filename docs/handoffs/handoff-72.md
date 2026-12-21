# CubeMeet handoff 72 (21 Dec 2026, holds session 75)

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT design pictures. Read from `/mnt/user-data/uploads` before asking Renz for anything. When you need a file, give him a PowerShell command that copies it to the clipboard and tell him to paste into the CHAT:
`$files = @("p1","p2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`
Older handoffs and `docs/archive/` are history. No design pictures or mockups: list frames and elements in chat, then build.

## Read first
`CLAUDE.md` (rules, UI rules, delivery pattern, STANDING BRIEF), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` section 9 (newest bullets: 7c, 7d, Switch account).

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) on Supabase. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`, Windows PowerShell, Android emulator, Docker, hosted project `nkajmynmcusknfmgwlgj`.

## State
- Git: 7c and 7d finished and committed; only the untracked `a.out` stays out (never commit it). Local and hosted migrations match through `20261221200000`. 1093 pgTAP tests, 28 files.
- 7c part 2 and 7d Android emulator checks passed. iOS and web not checked.

## FIRST
Ask for `git status; git log --oneline -5` as one command.

## Next: switch account (owner request, 21 Dec 2026, NOT designed yet)
Owner's words, condensed: keep as many accounts on the device as he wants and switch between them quickly without entering credentials again, like Instagram's account switcher. It is not in the PRD; record it there when designed.
1. Read the code first: `src/lib/supabase.ts` and the secure session storage adapter it uses, the auth provider (`src/features/auth/`), login and sign-up routes and guards, Profile tab, Settings (log out), the tab layout, the notification bell and realtime subscription, any cached per-user data.
2. Check current Supabase JS and `expo-secure-store` docs before designing (several stored sessions, refresh token rotation and reuse detection, `signOut` scope, `setSession`, SecureStore size limit, web storage). Do not rely on memory.
3. Then ask the rules ONE tappable question at a time with a recommendation, list frames, get approval, build.
Questions to settle: where the switcher opens (check whether native tabs support long press before offering it); Log out removes only the current account or offers "all"; an expired or revoked session (show the account, ask for the password); how "Add account" reaches login and sign-up while signed in; account cap; web behaviour; whether other accounts show unread badges.
Security: never store passwords; tokens only in secure storage; everything per user (lists, badges, realtime, drafts in memory) must reset on switch so one account never sees another's data.

## After that
Podium (after solves, Phase 8), then phases 8 to 13 in `docs/ROADMAP.md`. Phase 5 slices 4 and 5 stay postponed. Later code must extend `set_my_events`, `remove_cubemeet_event`, `remove_participant_event`, `remove_round` and `delete_cubemeet` for round assignments and solves.

## Small open items (not requested)
- Status and decisions files are over size: fold old Done lines into `docs/archive/` with a guarded patch.
- Never reported on screen: 6c, 6d, 7b, the final Cubemeets tab card (mention once, do not push).
- Tab card shows "In person" or "Online", not the venue. Set Clock `is_active` false in July 2027. PRD "17 official events" (sections 7, 11.3) is out of date.

## Working notes
- Renz answers short: ask for exact lines, name the exact command, check `git log`. One tappable question at a time.
- File cards get a new session prefix (`s76-`). New files: `Test-Path`, then `Move-Item`. Edits: all-or-nothing `.ps1` (each needle exactly once, CRLF kept, prints OK or SKIPPED); run `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`, then prettier, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`.
- Checkpoint: one chained `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command.
- Types: `$typesOut = npx supabase gen types 2>$null; [IO.File]::WriteAllText("$PWD\src\types\database.types.ts", ((($typesOut) -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding($false)))` (a changed function shows as one rewritten line in the diff).
- Hosted: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`, then without; `TransportError`: run again.
- Spacing is rem based; cards use `CARD_SHADOW`; outline icons beside regular text, filled beside bold.
