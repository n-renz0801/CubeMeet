# CubeMeet handoff 56 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only four docs (`CLAUDE.md`, the status file, the decisions file and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; read "Edit Cubemeet (screen 12 ...)" and "Resume Draft"). That is all you need to start.
2. Read on demand only: `docs/ARCHITECTURE.md` (new table pattern), `docs/PRD.md` section 5, `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go (same Wi-Fi), Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Slice 1 is finished. Screen 11 (creator tools on the Cubemeet page: Edit and Start or Conclude card, quiet red Delete row) is built as a SHELL and checked on Android; its buttons only show a message. Section header icons on that page are filled, size 20; there are no captions under the buttons.
- Screen 12 (Edit Cubemeet) has NO separate design. Renz decided it reuses the create flow in edit mode (decisions section 9). DATABASE DONE and pushed: `update_cubemeet` (migration `20261219120000`, creator only, Upcoming or Ongoing only, status and `published_at` unchanged, name required, current community may be kept even if no longer owned), pgTAP test `supabase/tests/update_cubemeet.test.sql` (36 tests, all 14 files pass). Local and hosted migration lists match.
- NOT DONE: generated types are not regenerated (the app cannot call `update_cubemeet` typed yet); no client code for edit mode.
- Check `git status` and `git log --oneline -5`: the last commits are the handoff commit, then `0cc5356` (migration and test). Only the untracked `a.out` stays out (never commit it).

## What comes next (one small step at a time)
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks).
2. Regenerate the types (CLAUDE.md says after each schema change, but the exact command is not in the docs: look in `package.json` scripts or ask Renz what he used; the CLI prints an oxfmt hint, ignore it). Then `npx tsc --noEmit`.
3. Client side of screen 12. Ask for the code first with the clipboard command in CLAUDE.md. Files: `src/app/create-cubemeet.tsx`, `create-cubemeet-screen.tsx`, `review-step.tsx`, `leave-draft-dialog.tsx`, `cubemeets-api.ts`, `cubemeet-screen.tsx`. Planned pieces:
   - `cubemeets-api.ts`: `updateCubemeet(input)` calling `supabase.rpc("update_cubemeet", ...)` with the same null cast as `saveCubemeet`; map `cubemeet_not_found`, plus the existing errors (`name_required`, `not_community_owner`, dates, link, time zone).
   - `ResumeLoader` (in `create-cubemeet-screen.tsx`) treats a non-draft as not found today. New rule: draft = draft mode; Upcoming or Ongoing and the viewer is the creator = edit mode (get the viewer id like `viewerIdOf` in `cubemeet-screen.tsx`); everything else = not found. The notice texts say "Draft"; edit mode needs neutral wording for the not found case (ask Renz, one question).
   - Edit mode form: opens at Review with everything filled in (my proposal, NOT yet confirmed by Renz: ask one tappable question if in doubt); header "Edit Cubemeet"; Review shows "Save changes" and hides Save draft and the "goes live right away" notice; the hero card on Review has a HARD-CODED Upcoming chip: show the real status; each group Edit goes to step 0, and from step 0 Next must go straight back to Review (skip the two Coming later steps); Review Back and the header back leave the screen.
   - Leave dialog in edit mode: "Discard changes?" with Keep editing and Discard only (no Save draft), shown only when the form differs from the saved copy (the snapshot logic already exists).
   - After a successful save go back to the Cubemeet page and make the page reload (it loads once in an effect on `id`; add a reload on focus).
   - `cubemeet-screen.tsx`: `onManage("Edit Cubemeet")` opens `/create-cubemeet?id=<id>`.
   - Record the final screen rules in decisions section 9 (at most 5 lines), then update the status file.
4. Then screen 13 (Start, Conclude, Delete) as a shell: ask Renz for its design picture, ONE picture only, when its turn comes.
5. Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on tab draft cards; default cover image (placeholder cube now); retrofitting older screens (only on request); a "see more" for long descriptions on screen 10; whether card dates add the year when it is not the current year (my choice, unconfirmed).

## Design pictures
Renz holds the pictures of screens not yet built and sends each one only when that screen is about to be built. Screen 12 needs none. Never ask for all of them and never open pictures of built screens. Next picture: screen 13, when its turn comes.

## Awaiting verification
- Screen 11 and everything before it: Android emulator checked; NOT verified on iOS and web (`boxShadow`, `borderCurve`, `Modal`, the SVG cube); iOS swipe-back may skip the screen 09 dialog.
- `update_cubemeet`: tested only by pgTAP (local) and applied to hosted; never called from the app yet.
- Not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers, many Cubemeets (no paging yet), dates in other years.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He tunes design values by feel and sometimes edits files himself.
- File cards get the session prefix (`s59-` next); edits to existing files go through a guarded all-or-nothing `.ps1` (the session 58 ones handle LF and CRLF); replaced files are file cards checked against `git status` first.
- Migrations: name must sort after the newest on hosted (now `20261219120000`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types. The first hosted call often fails with `TransportError`: run it again. The local stack needs `npx supabase start *> $null` first.
- After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
