# Recovery: continuing CubeMeet in another Claude account or session

1. Read in this order: `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, then the newest `docs/handoffs/handoff-NN.md` (the upload holds only these, this file and, for the screen in hand, one picture). Read `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` and `docs/design/README-*.md` ON DEMAND only (see `CLAUDE.md`, "Token budget rules"). Before screen work, ask for ONE picture only: the screen about to be built (see `CLAUDE.md`, "UI rules", Design pictures). Do not open pictures of screens already built. Older handoffs are history; their still-valid working notes are in `CLAUDE.md` and in the working notes of the newest handoff. If the handoff and the status file disagree, the status file and `git log` win.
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
2. Update `docs/IMPLEMENTATION_STATUS.md`: what is done, the last commit hash, uncommitted work, and the exact next step.
3. Record any decision made in chat that is not yet in `docs/DECISIONS_AND_OPEN_ITEMS.md`.
4. Write a handoff prompt as `docs/handoffs/handoff-NN.md` containing: a short project summary, the read-first list from the top of this file, the current state, the next step, and anything awaiting verification (for example "Android tested, iOS untested"). In a phase with design pictures (Phase 4, Phase 5) it must also say which design pictures the owner has already sent, that he still holds the rest and sends each one only when that screen is about to be built, and which screen is next.
5. The owner commits these files (the handoff, the docs and `scripts/prepare-upload.ps1` must be committed). Then give him THIS command, unchanged, every time:

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1

   It copies ONLY `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/RECOVERY.md` and the newest handoff into a new numbered folder `Downloads\cubemeet-uploadN` and prints the file list and the count. He uploads every file of that folder to the new session and pastes the handoff prompt; the picture of the next screen is sent separately, alone, when that screen is about to be built. Do not write a different upload command or file list by hand.