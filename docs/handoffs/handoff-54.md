# CubeMeet handoff 54 (10 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only four docs (`CLAUDE.md`, the status file, the decisions file and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5, including the new screen 10 entry). That is all you need to start.
2. Read on demand only: `docs/ARCHITECTURE.md` (new table pattern, needed for the database step), `docs/PRD.md` section 5 (Cubemeet management), `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Phases 3 (communities) and 4 (friends, search, notifications) are COMPLETE on Android. Phase 5 is a DESIGN-AND-SHELL pass (fixed sample data, NO database). Screens 01 to 10 are built; 01 to 09 were checked by Renz on the emulator, screen 10 on his phone.
- Screen 10 (Cubemeet page, visitor view, session 54): route `/cubemeet?id=...` (`src/app/cubemeet.tsx`, `cubemeet-screen.tsx`, `cubemeet-cube-art.tsx` with SVG cube and frosted squares, `cubemeet-page-sample-data.ts`). Full rules are in decisions section 9. The header took four rounds to match the picture; Renz accepted it ("we can deal with this now"). Change the header art only on request.
- Screen 06 "View Cubemeet" opens the page with `router.replace` (Back then goes to the Cubemeets tab). Cubemeet cards on the tab are NOT connected to the page yet.
- New packages this session: `expo-clipboard` (copy the online link) and `react-native-svg` (header cube).
- Git: check `git status` and `git log --oneline -5`. The code commit is "Add screen 10 Cubemeet page shell"; a docs commit may follow it. Only the untracked `a.out` is left out (never commit it).
- Shell switches, keep ALL at "ready": `SHELL_STATE`, `REVIEW_SHELL_STATE`, `DRAFTS_SHELL_STATE`, `DELETE_SHELL_STATE`, `LEAVE_SHELL_STATE`, `PAGE_SHELL_STATE`; and `PAGE_PREVIEW_ID` stays `null`.

## What comes next
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks).
2. ORDER SET BY RENZ (10 Dec): the shell pass stops here. Do the REAL DATABASE for slice 1 (screens 01 to 09) together with the read side of screen 10. Ask the rules ONE tappable question at a time and write each answer in decisions section 9 BEFORE any migration. Then: migration, pgTAP tests, replace the sample data, hosted push (order in the working notes).
3. Rule topics to settle (suggested, ask only what is open): field limits (name, description, location parts; shell values are unconfirmed); how drafts and Cubemeets are stored (one table with a status or two); the step number saved with a draft; "Last saved" time; who may read what (drafts only their creator; Cubemeets any signed-in user); storing the original time zone with the dates; location kinds (physical, online, not specified); community association (must the creator be a member, which communities the sheet offers, see open items); the creator is the first organizer (Creator tag on the page); delete a draft; the unique shareable link id (slice 4, only note it).
4. At the build: connect the tab cards, Created and screen 10 to real ids; the community card and the organizer row open `/communities/[id]` and `/users/[id]`; swap the initials circle for the shared `Avatar`; move `InfoRow`, `Hairline`, `PillButton`, `dateTileOf` out of `review-step.tsx` into a shared file (screens 06, 10 and `leave-draft-dialog.tsx` import from it); delete the shell files listed in decisions section 9 (`cubemeets-sample-data.ts`, `drafts-sample-data.ts`, `created-cubemeet-store.ts`, `cubemeet-page-sample-data.ts`, `SAMPLE_COMMUNITIES`) and the `PAGE_*` switches.
5. Screens 11 and later (edit, start, conclude, delete, concluded page, organizers, transfer) come AFTER the slice 1 database, each as a shell followed by its own database step (list in `docs/design/README-design-brief-p5.md`). Renz sends ONE design picture at a time, only for the screen about to be built.
6. Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on Cubemeets tab draft cards; default cover image (placeholder cube now); which communities the real Community sheet offers; retrofitting older screens with the new shadow and corner scale (only on request); a "see more" for descriptions longer than 5 lines on screen 10.

## Code the next session needs
The database step reads and replaces the shell code. Ask in batches, ONE clipboard command at a time. First batch (the shapes of the values):

```powershell
$files = @("src\features\cubemeets\cubemeets-sample-data.ts", "src\features\cubemeets\drafts-sample-data.ts", "src\features\cubemeets\location-sheet.tsx", "src\features\cubemeets\location-detail.ts"); $files | ForEach-Object { "===== $_"; if (Test-Path -LiteralPath $_) { Get-Content -LiteralPath $_ } else { "MISSING" } } | Set-Clipboard
```

(`location-detail` may be `.tsx`; the command prints MISSING if the name is wrong.) Already seen this session and described in the files: `dates-model.ts` (`DatesValue`), `community-sheet.tsx`, `review-step.tsx`, `cubemeet-created-screen.tsx`, `create-cubemeet-screen.tsx`, `cubemeet-screen.tsx`. Later batches: `cubemeets-screen.tsx`, `your-drafts-screen.tsx`, `leave-draft-dialog.tsx`, `time-zones.ts`.

## Awaiting verification
- NOT verified: iOS and web for everything in Phase 5 (`boxShadow`, `borderCurve`, `Modal`, the SVG cube); iOS swipe-back may skip the screen 09 dialog.
- Screen 10 (Android phone): the copy-link tap, the loading and error frames (switch `PAGE_SHELL_STATE`), the three sample frames (switch `PAGE_PREVIEW_ID` to "upcoming", "ongoing", "concluded") were not all looked at.
- Screen 09 in the real build: comparing with the saved copy and resuming at the saved step.
- Edge cases not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting. He tunes design values by feel in rounds, sends screenshots and sometimes edits files himself. When he sends a reference picture, match STRUCTURE (rows, alignment, gradient, shapes), not only colors.
- Android draws nested transformed Views badly: draw shapes such as the cube with `react-native-svg`. Stacked translucent layers imitate a blur. NativeWind `h-12 w-12` renders about 42 px here. `boxShadow` blurs on Android; `elevation` never does.
- `Intl.DateTimeFormat` punctuation depends on the phone locale: build date text from `formatToParts` in one fixed pattern. Budget widths for a 375 px phone (card inner width about 311 px).
- After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
- Edits to existing files go through a guarded `.ps1` (see CLAUDE.md delivery pattern); new files are file cards with a session prefix, then ONE PowerShell block. Docs edits use the same guarded script.
- Migrations: name must sort after the newest on hosted (`20261209170000_list_communities_order_by_name.sql`; check `supabase\migrations`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types.
- The phone's floating assistive gear in Renz's screenshots is a phone overlay, not the app.
