# CubeMeet handoff 59 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the screen 14 and screen 15 bullets are new).
2. Read on demand only: `docs/PRD.md` section 5 (5.2 roles, 5.3 organizer management, 5.4 transfer; Renz can paste it with `Select-String -Pattern "organizer" -Context 1,10 | Set-Clipboard`), `docs/ARCHITECTURE.md` (new table pattern), `docs/design/README-design-brief-p5.md` (screen list; it was NOT in the upload last time).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Screens 01 to 14 are built and Android checked. Screen 14 (Concluded page) is committed and pushed (`c98808e`): it is the screen 10 page with a concluded look (navy header, laurel wreath in `cubemeet-wreath.tsx`, a quiet note); no new route, no migration.
- Screen 15, Organizers, is built as a SHELL (sample data, NO database) and is UNCOMMITTED on Renz's disk. New files: `src/app/cubemeet-organizers.tsx` (route `/cubemeet-organizers?id=`), and in `src/features/cubemeets/`: `organizers-screen.tsx`, `add-organizer-sheet.tsx`, `remove-organizer-dialog.tsx`, `organizer-parts.tsx`, `organizers-sample-data.ts` (shell file, delete at the real build). Edited: `cubemeet-screen.tsx` (SectionHead gets an optional link; the Organizers heading shows "Manage" for the creator of an Upcoming or Ongoing Cubemeet, otherwise "See all") and `manage-cubemeet-dialog.tsx` (`DestructivePill` is now exported).
- Shell switches in `organizers-screen.tsx`: `ORGANIZERS_SHELL_STATE` (creator, visitor, concluded, empty, loading, error; keep "creator") and `REMOVE_SHELL_RESULT` (keep "ok").
- Only `a.out` is untracked besides the screen 15 files (never commit it). The docs and this handoff are committed in one commit; the screen 15 code is not.

## FIRST: handle these errors (Renz's last output)
1. `npx tsc --noEmit` gave TS2322 at `cubemeet-screen.tsx` line 729: `"/cubemeet-organizers"` is not a known route. This is the typed-routes cache: the route file exists but `npx expo start -c` was not restarted after adding it. Ask him to stop Expo, run `npx expo start -c`, wait until it is up, then `npx tsc --noEmit` in a second terminal. If it still fails, check that `src/app/cubemeet-organizers.tsx` exists and that its default export is a component.
2. `npx expo lint` warns "Unused eslint-disable directive" at `organizers-screen.tsx` line 68. Remove the whole `// eslint-disable-next-line @typescript-eslint/no-unused-vars ...` line above `export function OrganizersScreen` (the rule does not fire there). A tiny one-line edit: give the `Edit-One` form (his preference), or a guarded `.ps1`. Then lint must be clean.
3. After both are clean: `npx prettier --write` on the screen 15 files, then Android emulator checks: Manage link on the Organizers heading opens the screen; no white header bar (if one shows, the root layout needs a `Stack.Screen` entry for the route); back circle works; Add opens the sheet and adds a person; Remove asks first and the row goes away; switch the constant to check visitor (long name), concluded (note, no controls), empty, loading and error. Also check the Concluded Cubemeet page still looks right.
4. Ask Renz yes or no on the "Manage / See all" link (my proposal, unconfirmed; one small removable edit).
5. Then commit by name (see the chained commit form below), push, and record "Android checked" in the docs.

## What comes next (one small step at a time)
1. Ask for `git status; git log --oneline -5` as ONE command (owner preference 19 Dec 2026).
2. Do the error items above.
3. Screen 15 DATABASE step (own migration and pgTAP test; ask Renz ONE question at a time, write the rules into decisions section 9 first). PRD 5.3: only the creator appoints and removes organizers; any registered user, including a participant, can be appointed; no acceptance needed; the appointed person is notified; removal revokes management at once; changes are recorded in Activity History (no such table yet: ask what to do now); no changes after conclusion. Questions to ask: table shape (tied to profile ids, never Auth ids), who can read the list, the notification type for "you were appointed", what the creator row is (the creator is not a row today), whether organizers may already Edit and Start in this slice (PRD 5.9, 5.10: organizers edit and manage the start, only the creator concludes or deletes; this would extend `update_cubemeet` and `start_cubemeet` and the page's `canManage`), the "Organizer" chip on the Cubemeets tab, and the account-deletion rule (organizer roles removed in unconcluded Cubemeets, kept in concluded ones, per decisions section 5).
4. Later slices must also extend `delete_cubemeet` (events, rounds, registrations, solves, link and QR, notifications) and make ownership transfer turn the old creator into an organizer (PRD 5.4).
5. After screen 15: ask Renz which screen is next (transfer is the likely one) and for its design picture, ONE picture only. If he has none, offer a brief for another AI in his format (frames, content, style rules, NO layout; written decisions win). Do not build before the picture arrives.

## Design pictures
Renz sent the pictures of the screens built so far, including screen 14 and screen 15. He holds the rest and sends each one only when that screen is about to be built. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
Screen 15 shell: nothing checked yet (see FIRST). Otherwise see "Not verified" in the status file (iOS and web, edge cases). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He tunes design values by feel. He sometimes pastes a whole console transcript back: ignore the "not recognized" noise lines.
- Git checkpoint form (owner, 19 Dec 2026): ONE chained command, `git commit -m "..."; git status; git log --oneline -5`; push as its own command. `CLAUDE.md` and `docs/RECOVERY.md` may still say "two separate commands": the owner's preference wins, and a guarded patch (`s61-docs-git-chain.ps1`, in the previous session's outputs) may or may not have been applied. If the wording is still old, offer one small guarded patch.
- File cards get the session prefix (`s62-` next). Edits to existing files go through an all-or-nothing `.ps1` (each needle is a single-quoted here-string and must occur exactly once; CRLF or LF is kept; nothing is written if any edit fails; no backticks inside double-quoted strings; build newlines with `[char]13` and `[char]10`). New files are file cards checked with `Test-Path` first. Tiny one-line edits: `Edit-One 'old' 'new'`.
- Regenerating types: the command is in `CLAUDE.md` (no `--schema` flag). Migrations: the name must sort after the newest on hosted (now `20261219140000`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types. The first hosted call often fails with `TransportError`: run it again. The local stack needs `npx supabase start *> $null` first.
- After adding a route, restart `npx expo start -c` before `npx tsc --noEmit` (typed routes). After installing a package `npx expo lint` can show a stale "unable to resolve" error: check with `npx eslint --no-cache <file>`.
- Dialogs (`ManageCubemeetDialog`, `RemoveOrganizerDialog`, `DeleteDraftDialog`, `LeaveDraftDialog`, `DiscardChangesDialog`) share one popup shape (centered, 16 px corners, `CARD_SHADOW`, dimmed backdrop, `PillButton` from `cubemeet-parts.tsx`, `DestructivePill` for the pale red action).
- Skills: read only the opening (about 60 lines) of `frontend-design` and `impeccable` for a NEW pattern and tell Renz which were read; the organizers screen reused approved patterns, so none were needed.
