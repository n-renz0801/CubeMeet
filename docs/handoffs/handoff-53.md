# CubeMeet handoff 53 (10 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only four docs (`CLAUDE.md`, the status file, the decisions file and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5). That is all you need to start.
2. Read on demand only: `docs/PRD.md` section 5 (Cubemeet management) for the Cubemeet page rules; `docs/design/README-design-brief-p5.md` (screen list); other docs and design READMEs only if the task needs them.

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Phases 3 (communities) and 4 (friends, search, notifications) are COMPLETE on Android. Phase 5 is a DESIGN-AND-SHELL pass (fixed sample data, NO database). Screens 01 to 09 are built and checked by Renz on the Android emulator; tsc, lint and prettier were clean.
- Git: HEAD `0ba3141` "Document screen 09 decisions and no-autosave drafts" (screen 09 code is `a7ebe88`). Only the untracked `a.out` is left out (never commit it). The handoff files of this step may be uncommitted: check `git status`.
- Screen 08 (Delete draft): delete exists ONLY on Your drafts; no trash on the Cubemeets tab draft card. Screen 07 header is FINAL (`GLOW_RINGS` 80, `SHEET_PULL` 16).
- Screen 09 (Leave without saving, `leave-draft-dialog.tsx`): NO autosave. Drafts are saved only by "Save draft" (Review button or the dialog); the dialog opens on Back from step 1 when the person set a value; after a save the person goes to the Cubemeets tab; Resume opens the step they were on when saved. Full rules are in decisions section 9; PRD section 5 is updated.
- Shell switches, keep ALL at "ready": `SHELL_STATE`, `REVIEW_SHELL_STATE`, `DRAFTS_SHELL_STATE`, `DELETE_SHELL_STATE`, `LEAVE_SHELL_STATE`.

## Design pictures
- Renz sends ONE picture at a time, only for the screen about to be built. He ALREADY HAS the screen 10 picture (made with another AI from a prompt Claude wrote) and has NOT sent it yet. Ask for it only when you start building screen 10. Do not ask for other pictures and do not redraw.
- The screen 10 prompt asked for four frames: (1) Upcoming, everything filled in; (2) Ongoing, online location, Independent, no description; (3) Concluded, very long name, location "Not specified", dates "Not set"; (4) loading skeleton and error ("Couldn't load this Cubemeet. Try again."). Content: gradient header with back circle, hero card (cover, status chip, name, description, tonal Share), "Where and when" card (calendar tile, dates, original time zone, "On this phone" note, location row), "Community" card, "Organizers" card (creator first with a Creator tag), and two quiet flat rows "Events and rounds" and "Participants" marked "Added later".
- Where a picture and the written decisions differ, the WRITTEN decisions win. Compare STRUCTURE (rows, alignment), not only colors.

## What comes next
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks). Renz said tsc and lint are not needed at the start (both were clean at the end of session 53).
2. Screen 10, Cubemeet page (visitor and participant view). Read PRD section 5 for the page rules. Ask Renz for the screen 10 picture, compare it with the brief row and decisions, flag conflicts, ask any open rules ONE tappable question at a time, then build it as a shell with sample data. Use a query-parameter route (for example `src/app/cubemeet.tsx`), not `[id]`. The "View Cubemeet" button on screen 06 is an alert for now: connect it when screen 10 exists. Cubemeet cards on the tab are not connected either.
3. ORDER CHANGED by Renz (10 Dec): after screen 10 is built as a shell, STOP building shells and do the real database for slice 1 (screens 01 to 09) together with the read side of screen 10: rules one question at a time and written in decisions section 9, then migration, pgTAP tests, replace the sample data (shell files to delete are listed in section 9). Screens 11 and later (edit, start, conclude, delete, concluded page, organizers, transfer) come afterwards, each as a shell followed by its own database step (list in `docs/design/README-design-brief-p5.md`). Do NOT finish all 24 shells first.
4. Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on Cubemeets tab draft cards; default cover image (placeholder now); which communities the real Community sheet offers; retrofitting older screens with the new shadow and corner scale (one screen at a time, only on request).
5. New screens follow the corner scale, `CARD_SHADOW` and the standing brief without being asked. Do NOT ask "design only or shell": he chose "design each screen, then build it as a shell right after".

## Code the next session needs
Screen 10 reuses the hero card, date tile and info rows of Created and Review. Ask for ONE clipboard command:

```powershell
$files = @("src\features\cubemeets\cubemeet-created-screen.tsx", "src\features\cubemeets\created-cubemeet-store.ts", "src\features\cubemeets\cubemeet-cover.tsx", "src\features\cubemeets\dates-model.ts"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard
```

What the shared files export (so you need not ask unless you edit them):
- `review-step.tsx`: `ReviewStep`, type `ReviewShellState`, and exported `dateTileOf`, `InfoRow`, `Hairline`, `PillButton` (`label`, `onPress`, `variant`, `icon`, `loading`, `disabled`, `grow`). `create-cubemeet-screen.tsx` has its own copy of `dateTileOf`. `leave-draft-dialog.tsx` imports `PillButton` from `review-step.tsx`. Move these to a shared file when screen 10 needs them.
- `leave-draft-dialog.tsx`: `LeaveDraftDialog`, `LeavePhase`, `LEAVE_SHELL_STATE`, `FAKE_SAVE_MS`. `delete-draft-dialog.tsx`: `DeleteDraftDialog`, `DeletePhase` (`ConfirmDialog` is red-action only).
- `cubemeets-sample-data.ts`, `drafts-sample-data.ts`, `created-cubemeet-store.ts` (`setCreatedCubemeet`, `getCreatedCubemeet`), `cubemeet-cover.tsx` (`CubemeetCover` `status`, `size`), `dates-model.ts` (`DEFAULT_DATES`, `formatDatesRow`, `buildPreview`), `community-sheet.tsx` (`CommunitySheet`, `SAMPLE_COMMUNITIES`, `formatCommunity`, `DEFAULT_COMMUNITY`), `location-sheet.tsx` (`formatLocation`), `location-detail` (`locationDetail`), `create-header-backdrop.tsx` (`CREATE_PAGE_BG`), `drafts-header-backdrop.tsx` (FINAL).
- Shared UI: `@/components/ui/card-shadow`, `button`, `gradient-header`.

## Awaiting verification
- Android emulator: screens 01 to 09 checked by Renz. NOT verified: iOS and web for everything in Phase 5 (`boxShadow`, `borderCurve`, `Modal`), and iOS swipe-back may skip the screen 09 dialog.
- Not verified for screen 09 in the real build: comparing with the saved copy (dialog only when changed since the last save) and resuming at the saved step; the shell has no saved copy.
- Edge cases not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting. He tunes design values by feel in rounds and sometimes edits files himself.
- NativeWind `h-12 w-12` renders about 42 px here. `boxShadow` blurs on Android; `elevation` never does.
- `Intl.DateTimeFormat` punctuation depends on the phone locale: build date text from `formatToParts` in one fixed pattern. Budget widths for a 375 px phone (card inner width about 311 px).
- Edits to existing files go through a guarded `.ps1` with an `Edit-File` helper that keeps CRLF (see CLAUDE.md delivery pattern); new files are file cards with a session prefix, then ONE PowerShell block.
- Migrations: name must sort after the newest on hosted (`20261209170000_list_communities_order_by_name.sql`; check `supabase\migrations`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types.
- The phone's floating assistive gear in Renz's screenshots is a phone overlay, not the app.
