# CubeMeet handoff 57 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the Edit Cubemeet bullet is now BUILT). That is all you need to start.
2. Read on demand only: `docs/ARCHITECTURE.md` (new table pattern), `docs/PRD.md` section 5 (5.9 has the status rules), `docs/design/README-design-brief-p5.md` (screen list; row 13 is the next screen).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go (same Wi-Fi), Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Everything is committed and pushed: `8d311b4` (types for `update_cubemeet`), `5640930` (edit mode, screen 12 client side), `5004a53` (docs); the handoff commit follows. Only the untracked `a.out` stays out (never commit it). Check `git status` and `git log --oneline -5` first.
- Screens 01 to 12 are built and Android checked. Screen 12 (Edit Cubemeet) is finished: database function, types, `updateCubemeet`, edit mode of the create flow (form only, Save changes, Discard changes dialog), the Cubemeet page reloads on focus.
- Screen 13 (Start, Conclude and Delete dialogs) is NOT started. Hosted migration list matches local (last `20261219120000`).

## What comes next (one small step at a time)
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks).
2. Ask Renz for the screen 13 design picture, ONE picture only. In session 59 he was given a brief for another AI, written in his format (frames, content, style rules, NO layout: the AI chooses the layout): frames Start, Conclude, Delete, and a working and failed state. He sends the picture when he has it. Do not build before it arrives. Where the picture and the written decisions differ, the written decisions win.
3. Facts for screen 13 (nothing else is decided): PRD 5.9 says organizers manage the start, only the creator concludes, conclusion is permanent and read-only, no reopening. Brief row 13: Delete is creator only and permanent (removes events, rounds, registrations and solves, invalidates the link and QR code, notifies participants). Start has no rule beyond Upcoming to Ongoing: invent nothing. For now only the creator sees the buttons (organizers come in slice 3).
4. Build it as a SHELL first: the dialogs wired to the buttons in `cubemeet-screen.tsx` (`onManage("Start Cubemeet")`, `"Conclude Cubemeet"`, `"Delete Cubemeet"` still show an Alert). Then its database step (own migration and pgTAP test; ask Renz one question at a time about what exists now, since links, QR codes and notifications come in later slices).
5. Open Phase 5 design questions (one at a time, only when relevant) are listed in the status file.

## Design pictures
Renz sent the pictures of the screens built so far (screen 12 needed none: it reuses the create flow). He holds the rest and sends each one only when that screen is about to be built. Next: screen 13. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
See "Not verified" in the status file (iOS and web, edge cases, edit mode with a community the person no longer owns, an Ongoing Cubemeet with past dates). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He tunes design values by feel and sometimes edits files himself.
- File cards get the session prefix (`s60-` next). Edits to existing files go through an all-or-nothing `.ps1` with two helpers, `Use-File` and `Edit-One` (each needle is a single-quoted here-string assigned to `$o` and `$n`; it must occur exactly once; CRLF or LF is kept; nothing is written if any needle fails). New files are file cards checked with `Test-Path` first; replaced files are checked against `git status`.
- Regenerating types: the command is now in `CLAUDE.md` (no `--schema` flag, or the `graphql_public` block disappears).
- Migrations: name must sort after the newest on hosted (now `20261219120000`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types. The first hosted call often fails with `TransportError`: run it again. The local stack needs `npx supabase start *> $null` first.
- After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
