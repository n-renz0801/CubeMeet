# CubeMeet handoff 58 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the "Start, Conclude and Delete" bullet is now BUILT). That is all you need to start.
2. Read on demand only: `docs/ARCHITECTURE.md` (new table pattern), `docs/PRD.md` section 5 (5.9 has the status rules), `docs/design/README-design-brief-p5.md` (screen list; find the screen after 13).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go (same Wi-Fi), Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Screens 01 to 13 are built and Android checked. Screen 13 (Start, Conclude, Delete) is finished: shared dialog `manage-cubemeet-dialog.tsx`, migration `20261219140000` (`start_cubemeet`, `conclude_cubemeet`, `delete_cubemeet`, 34 pgTAP tests) on hosted, types regenerated, client functions in `cubemeets-api.ts`, real confirm in `cubemeet-screen.tsx`. Delete removes only the `cubemeets` row for now (owner choice); later slices extend it.
- Everything is committed; the handoff commit is the last one. The branch may be ahead of `origin/main`: check and push. Only the untracked `a.out` stays out (never commit it). Check `git status` and `git log --oneline -5` first.
- Hosted migration list matches local (last `20261219140000`).

## What comes next (one small step at a time)
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks).
2. Ask Renz which screen is next (the screen after 13 in `docs/design/README-design-brief-p5.md`: concluded page, organizers, transfer) and for its design picture, ONE picture only. If he has none yet, offer to write a brief for another AI in his format (frames, content, style rules, NO layout; the written decisions win over the picture). Do not build before the picture arrives.
3. Build it as a SHELL first, then its database step (own migration and pgTAP test; ask Renz one question at a time about what exists now, since links, QR codes, notifications and participants come in later slices).
4. Open Phase 5 design questions are listed in the status file.

## Design pictures
Renz sent the pictures of the screens built so far (screens 12 needed none; screen 13's picture was used). He holds the rest and sends each one only when that screen is about to be built. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
See "Not verified" in the status file (iOS and web, edge cases). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He tunes design values by feel and sometimes edits files himself. He sometimes pastes a whole console transcript back: ignore the "not recognized" noise lines and read the real outputs.
- File cards get the session prefix (`s61-` next). Edits to existing files go through an all-or-nothing `.ps1` with helpers `Use-File`, `Edit-One` and `Edit-Range` (each needle is a single-quoted here-string; it must occur exactly once; CRLF or LF is kept by converting the needle; nothing is written if any edit fails; several files can share one script). `Edit-Range` replaces from a unique start line to the first end line after it. New files are file cards checked with `Test-Path` first; replaced files are checked against `git status`.
- Regenerating types: the command is in `CLAUDE.md` (no `--schema` flag, or the `graphql_public` block disappears). After it: `git --no-pager diff --stat` must show only added lines.
- Migrations: the name must sort after the newest on hosted (now `20261219140000`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types. The first hosted call often fails with `TransportError`: run it again. The local stack needs `npx supabase start *> $null` first.
- After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
- Dialogs: `ManageCubemeetDialog` (screen 13) and the older `DeleteDraftDialog`, `LeaveDraftDialog`, `DiscardChangesDialog` share one popup shape (centered, 16 px corners, `CARD_SHADOW`, dimmed backdrop, `PillButton` from `cubemeet-parts.tsx`).
