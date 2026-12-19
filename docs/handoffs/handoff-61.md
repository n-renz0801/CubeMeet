# CubeMeet handoff 61 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files). Handoff 60 is history and is STALE for screen 15: ignore it.

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the bullet "Transfer ownership of a Cubemeet (screen 16...)" is the newest).
2. On demand only: `docs/PRD.md` section 5.4 (ownership transfer; Renz pastes it with `Select-String -Pattern "transfer" -Context 1,12 | Set-Clipboard`), `docs/ARCHITECTURE.md` (new table pattern), `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff (session 64)
- Screens 01 to 15 are built and real (database and client). Screen 15 (Organizers) is finished: organizers can edit and start, the notification, the Cubemeets tab chip; Android checked with two accounts.
- Screen 16, Transfer ownership, is a SHELL only (no database): `ownership-section.tsx` on the Organizers screen (creator of an Upcoming or Ongoing Cubemeet), route `/cubemeet-transfer?id=` (`transfer-picker-screen.tsx`, `transfer-confirm-dialog.tsx`, `withdraw-offer-dialog.tsx`), fake store `transfer-shell.ts`. Android emulator checks passed. Committed and pushed (`af1c30f`). ALL its wording and rules are unconfirmed (the owner confirmed none).
- Last hosted migration: `20261219160000`. Nothing new on hosted this session.
- Docs: session 64 condensed stale bullets (old text is now in `docs/archive/DECISIONS-superseded-session64.md` and `docs/archive/IMPLEMENTATION_STATUS-superseded-session64.md`, commit `25e7913`) and patched `CLAUDE.md` and `RECOVERY.md` (one chained git command; PRD, ARCHITECTURE and ROADMAP on demand). That last patch may be uncommitted: check `git status`.

## FIRST
Ask for `git status; git log --oneline -5` as ONE command. Expect a clean tree except the untracked `a.out`; the top commit should be the CLAUDE.md and RECOVERY.md patch ("Use one chained git checkpoint command..."). If those two files are modified and uncommitted, stage them by name and commit.

## What comes next (one small step at a time)
Screen 16 DATABASE step. Ask the owner the open points from the decisions bullet ONE at a time (tappable questions), record each answer, then: migration (name must sort after `20261219160000`; do not use `migration new`), pgTAP tests, `migration up`, `test db`, commit, hosted `db push --dry-run`, push, `migration list`, regenerate types, `tsc`; then the client (`transfer-shell.ts` is deleted and replaced by an api file), and a two-account emulator check. Open points: who may receive the offer (PRD 5.4); the old creator staying an organizer and the new creator's organizer row (both rows already exist by design); the recipient's notification with Accept and Decline; how `creator_id` changes; one pending offer per Cubemeet; what happens to a pending offer when the Cubemeet is concluded or deleted or an account is deleted; whether an offer can expire (community offers never expire, section 8). Verify the screen 16 wording in the shell with the owner at the same time.
After screen 16: ask which screen is next and for its design picture (ONE picture only). If he has none, offer a brief for another AI (frames, content, style rules, NO layout; written decisions win).

## Docs cleanup still open (none urgent)
- Decisions section 9 still has stale shell text in the screen 06 bullet (`created-cubemeet-store.ts`), the "Shell files to delete" bullet and the Resume Draft bullet ("Draft not found" for a published Cubemeet; now Edit mode). Replace each with one or two lines via a guarded patch that archives the old text (the session 64 patch `s64-docs-screen16-and-cleanup.ps1` is the model: line prefix must match once). The decisions file is still about 32 KB and the status file about 7.8 KB (target 6 KB): trim once more.
- The status file header says the full history is in `docs/archive/IMPLEMENTATION_STATUS-full-to-session52.md`, but that file does NOT exist in the repo (`docs/archive` was created only in session 64). Ask Renz whether it exists elsewhere; if not, fix that sentence.
- Dialog texts and notes marked "my choice, unconfirmed" in the decisions file stay open; do not re-ask unless relevant.

## Design pictures
Renz sent the pictures of the screens built so far. Screen 16 was built without a picture being recorded in the docs. He holds the rest and sends each one only when that screen is about to be built. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
Screen 16 is Android emulator only. See "Not verified" in the status file (iOS and web, edge cases, the Concluded note, empty and error frames of screen 15). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He sometimes pastes the clipboard into the TERMINAL by mistake (say "paste into the chat"). Use tappable questions for single choices, ONE question at a time.
- Git checkpoint: ONE chained command `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command. Stage by name; never `a.out`; never list an already staged deleted file.
- File cards get the session prefix (`s65-` next). Edits to existing files go through an all-or-nothing `.ps1` (each needle or line prefix must match exactly once; nothing is written if any edit fails). Replacement files are file cards moved over the old file after checking `git status`. New files: `Test-Path` first (expect False).
- Lint: `react-hooks/purity` rejects `Date.now()` in render (read it in `useFocusEffect` or a callback and keep it in state); `react-hooks/set-state-in-effect` (set state in a promise or timer callback). After adding a route restart `npx expo start -c` before `npx tsc --noEmit`.
- Migrations: write, `migration up`, `test db`, commit, hosted `db push --dry-run`, push, `migration list`, regenerate types (command in `CLAUDE.md`), `tsc`. The first hosted call often fails with `TransportError`: run it again.
- Dialogs share one popup shape (centered, 16 px corners, `CARD_SHADOW`, `PillButton`, `DestructivePill`). Skills: read only the opening of `frontend-design` and `impeccable` for a NEW pattern.
