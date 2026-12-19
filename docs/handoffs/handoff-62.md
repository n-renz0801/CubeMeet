# CubeMeet handoff 62 (19 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only five docs (`CLAUDE.md`, the status file, the decisions file, `docs/RECOVERY.md` and this handoff), NOT the app source and NOT the design pictures. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. Old history is in `docs/archive/` (do not read it unless a decision cannot be found in the active files). Handoff 61 is history: ignore it.

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5; the bullet "Transfer ownership of a Cubemeet (screen 16...)" is the newest).
2. On demand only: `docs/PRD.md` (only the section the next screen needs; Renz pastes it with `Select-String -Pattern "<words>" -Context 1,12 | Set-Clipboard`), `docs/ARCHITECTURE.md` (new table pattern), `docs/design/README-design-brief-p5.md` (screen list).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff (session 65)
- Screens 01 to 16 are built and real (database and client). Screen 16, Transfer ownership, was finished this session: migration `20261219180000` (offers table, offer, respond and withdraw functions, a trigger that cancels a pending offer when the Cubemeet is concluded, three notification types, 66 pgTAP tests), types regenerated, the offers API, the real picker, the Ownership section, the dialogs with the approved short wording, Accept and Decline in the notification row. Android emulator checks passed with two accounts (offer, decline, withdraw, accept).
- Hosted and local migrations match (last `20261219180000`).
- Not done on purpose (recorded in the status file): cancelling offers at account deletion, Activity History, the community link of a transferred Cubemeet.

## FIRST
Ask for `git status; git log --oneline -5` as ONE command. Expect a clean tree except the untracked `a.out`, with the handoff docs commit on top. If `git status` says the branch is ahead of `origin/main`, ask him to run `git push`.

## What comes next (one small step at a time)
Ask which Phase 5 screen is next and for its design picture (ONE picture only). If he has none, offer a brief for another AI (frames, content, style rules, NO layout; written decisions win; the screen list is in `docs/design/README-design-brief-p5.md`, read on demand). Events and Rounds screens wait for Phase 7.

## Docs cleanup still open (none urgent)
- Decisions section 9 still has stale shell text in the screen 06 bullet (`created-cubemeet-store.ts`), the "Shell files to delete" bullet (the screen 16 file `transfer-shell.ts` is already deleted) and the Resume Draft bullet ("Draft not found" for a published Cubemeet; now Edit mode). Replace each with one or two lines via a guarded patch that archives the old text (the session 65 patch `s65-patch-decisions-screen16.ps1` is the model: the line prefix must match exactly once). The decisions file is still about 33 KB: trim once more.
- Dialog texts and notes marked "my choice, unconfirmed" stay open; do not re-ask unless relevant.

## Design pictures
Renz sent the pictures of the screens built so far (screen 16 came from a picture made with another AI and was adjusted; the owner approved its wording in session 65). He holds the rest and sends each one only when that screen is about to be built. Never ask for all of them and never open pictures of built screens.

## Awaiting verification
Android only so far. See "Not verified" in the status file (iOS and web, edge cases). Do not repeat it per session.

## Working notes still useful
- Renz answers short ("all good", one word): ask for exact one-line facts and name the exact command. He often commits before reporting (check `git log`). He sometimes pastes the clipboard into the TERMINAL by mistake (say "paste into the chat"). Use tappable questions for single choices, ONE question at a time.
- Git checkpoint: ONE chained command `git add <names>; git commit -m "..."; git status; git log --oneline -5`; push as its own command. Stage by name; never `a.out`; never list an already staged deleted file.
- File cards get the session prefix (`s66-` next). Edits to existing files go through an all-or-nothing `.ps1` (each needle must match exactly once; nothing is written if any edit fails; use here-strings for multi-line text and let the script convert the line ends). Replacement files are file cards moved over the old file after checking `git status`. New files: `Test-Path` first (expect False).
- pgTAP: `conclude_cubemeet` works only on an Ongoing Cubemeet (start it first); `save_cubemeet(null, true, 0::smallint, 'Name', null, 'none', null x10, 'UTC', null)` publishes one.
- Lint: `react-hooks/purity` rejects `Date.now()` in render (read it in `useFocusEffect` or a callback and keep it in state); `react-hooks/set-state-in-effect` (set state in a promise or timer callback). After adding a route restart `npx expo start -c` before `npx tsc --noEmit`.
- Migrations: write the file by hand (name must sort after the last one), `migration up`, `test db`, commit, hosted `db push --dry-run`, push, `migration list`, regenerate types (command in `CLAUDE.md`), `tsc`. The first hosted call often fails with `TransportError`: run it again.
- Dialogs share one popup shape (centered, 16 px corners, `CARD_SHADOW`, `PillButton`, `DestructivePill`). Skills: read only the opening of `frontend-design` and `impeccable` for a NEW pattern.
