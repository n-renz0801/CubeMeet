# Recovery: continuing CubeMeet in another Claude account or session

**In the Claude desktop app:** open a new session in this folder (no worktree: it would miss `.env`, the packages and uncommitted files) and say "Read the newest handoff in docs/handoffs and do that step." Nothing has to be uploaded.

1. Read in this order: `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, then the newest `docs/handoffs/handoff-NN.md` (the upload holds only these and this file). Read `docs/SCREENS.md` (the final design, one page of it at a time), `docs/PRD.md`, `docs/ARCHITECTURE.md` and `docs/ROADMAP.md` ON DEMAND only (see `CLAUDE.md`, "Token budget rules"). Older handoffs are history. If the handoff and the status file disagree, the status file and `git log` win.
2. Ask the owner for `git status; git log --oneline -5` as ONE command to confirm the current state.
3. Continue from the first unfinished item in `IMPLEMENTATION_STATUS.md`. Do not redo finished steps.
4. Follow the working rules in `CLAUDE.md`: one small step at a time, exact commands, wait for results, verify versions in current docs, never ask for secrets.
5. Local setup if starting on a new machine:
   - Node 22.13 or newer, Git, Android Studio with an emulator, VS Code
   - `git clone` the repo, `npm install`
   - Copy `.env.example` to `.env` and fill the project URL (base URL only) and publishable key from the Supabase dashboard
   - `npx supabase login`, then `npx supabase link --project-ref nkajmynmcusknfmgwlgj`
   - Expo Go on the emulator must match SDK 57 (57.0.9)
   - `npx expo start -c`
6. Update the docs at the end of every working session.

## Handoff protocol

Use this when the owner says "handoff" or expects to hit a usage limit. A new session or account only has what is in this repository, so the repository must be current.

1. Ask the owner for `git status; git log --oneline -5` as ONE command.
2. Update `docs/IMPLEMENTATION_STATUS.md` by EDITING it: fold finished work into "Done" in one line, replace "Current state" (last commit, uncommitted work, next step), add to the one "Not verified" list.
3. Record any decision made in chat in `docs/DECISIONS_AND_OPEN_ITEMS.md` as a FINAL RULE (edit the existing line; no dated sections).
3b. Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\check-doc-size.ps1`; condense any file marked OVER (old text goes to `docs/archive/`) before continuing.
4. Write `docs/handoffs/handoff-NN.md` under 4 KB: short project summary, the read-first list, current state, the FIRST command to ask, the next slice, a few working notes. Nothing that is already in the status or decisions files (no per-screen specs, no verification lists).
5. (Not in the desktop app, where the commit is enough.) The owner commits these files (the handoff, the docs and `scripts/prepare-upload.ps1` must be committed). Then give him THIS command, unchanged, every time:

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1

   It copies ONLY `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/RECOVERY.md` and the newest handoff into a new numbered folder `Downloads\cubemeet-uploadN` and prints the file list and the count. He uploads every file of that folder to the new session and pastes the handoff prompt; Do not write a different upload command or file list by hand.