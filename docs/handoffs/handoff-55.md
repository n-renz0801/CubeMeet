# CubeMeet handoff 55 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only four docs (`CLAUDE.md`, the status file, the decisions file and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5, including the slice 1 database rules, "Slice 1 list rules" and "Card date text"). That is all you need to start.
2. Read on demand only: `docs/ARCHITECTURE.md` (new table pattern), `docs/PRD.md` section 5, `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go (phone and laptop must share the same Wi-Fi), Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Phases 3 and 4 are complete on Android. Phase 5 slice 1 (database for screens 01 to 10) is built and connected EXCEPT Resume Draft and the real behavior of screen 09. All code and docs are committed and pushed; last code commit `3da31a5`. Check `git status` and `git log --oneline -5`. Only the untracked `a.out` is left out (never commit it).
- Files: `src/features/cubemeets/cubemeets-api.ts` (save, delete, read one, owned communities; exports `parseYmd`, `parseHm`, `toStatus`), `cubemeets-list.ts` (`fetchMyCubemeets`, `useMyCubemeets`, card date and "Last saved" text, sorting), `cubemeets-screen.tsx` (tab; cards open `/cubemeet?id=`), `your-drafts-screen.tsx`, `cubemeet-screen.tsx` (page), `create-cubemeet-screen.tsx`, `review-step.tsx`, `community-sheet.tsx`, `cubemeet-created-screen.tsx`, `leave-draft-dialog.tsx`.
- `LEAVE_SHELL_STATE` (in `leave-draft-dialog.tsx`) is the only shell switch left: keep "ready".
- This session: recorded the list order rule (upcoming and ongoing soonest first, concluded newest first, drafts newest saved first, no start date last) and the card date rule (the Cubemeet's own time, no zone, fixed pattern), built `cubemeets-list.ts`, connected the tab and Your drafts, removed the two sample-data files. Owner reported all emulator checks fine.

## What comes next
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks). Optional: `npx supabase migration list --remote=nkajmynmcusknfmgwlgj` to confirm the hosted migration (if log-in says "can't reach Cubemeet", the free project is probably paused: restore it in the dashboard).
2. RESUME DRAFT plus SCREEN 09 for real. Ask for the code with the command below. Needs: the create flow opens a draft by id (query parameter `?id=`, routes with brackets are avoided), loads it with `fetchCubemeet`, starts at `draftStep`, and saves it again with the same id; the Leave dialog opens only when the form changed since the last save (compare with the saved copy; defaults do not count); Save draft in the dialog and on Review calls `saveCubemeet` with `publish: false`; after a save the person goes to the Cubemeets tab. Tab card and Your drafts row call the resume route. Ask the rules still open ONE tappable question at a time and write them in decisions section 9 first (for example: what a draft that was deleted elsewhere shows; whether Resume on a draft of someone else is impossible: it reads as not found).
3. Leftovers: shared file for `InfoRow`, `Hairline`, `PillButton`, `dateTileOf` (and merge the second `dateTileOf` in `create-cubemeet-screen.tsx`); check that screen 10's community card and organizer row open `/communities/[id]` and `/users/[id]` and use the shared `Avatar`.
4. Screens 11 and later each as a shell, then their database step (list in `docs/design/README-design-brief-p5.md`). Renz sends ONE design picture at a time, only for the screen about to be built.
5. Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on tab draft cards; default cover image (placeholder cube now); retrofitting older screens (only on request); a "see more" for long descriptions on screen 10; whether card dates add the year when it is not the current year (my choice, unconfirmed).

## Code the next session needs
First batch (ONE clipboard command):

```powershell
$files = @("src\app\create-cubemeet.tsx", "src\features\cubemeets\create-cubemeet-screen.tsx", "src\features\cubemeets\leave-draft-dialog.tsx", "src\features\cubemeets\review-step.tsx"); $files | ForEach-Object { "===== $_"; if (Test-Path -LiteralPath $_) { Get-Content -LiteralPath $_ } else { "MISSING" } } | Set-Clipboard
```

Already seen and described: `cubemeets-api.ts`, `cubemeets-list.ts`, `your-drafts-screen.tsx`, `cubemeets-screen.tsx`, `delete-draft-dialog.tsx`, `dates-model.ts`, `cubemeet-cover.tsx`.

## Awaiting verification
- NOT verified: iOS and web for everything in Phase 5; iOS swipe-back may skip the screen 09 dialog.
- Not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers, many Cubemeets (no paging yet), dates in other years.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting. He tunes design values by feel in rounds and sometimes edits files himself.
- File cards get the session prefix (`s57-` next); edits to existing files go through a guarded all-or-nothing `.ps1` (the one used in session 56 handles CRLF); replaced files are file cards checked against `git status` first.
- The saved-list module sorts in the app; no paging yet. Creator ids are the profile id (equal to the Auth id today, as `fetchOwnedCommunities` assumes).
- Migrations: name must sort after the newest on hosted (check `supabase\migrations`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types.
- After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
