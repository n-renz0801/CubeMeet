# Recovery: continuing CubeMeet in another Claude account or session

1. Read in this order: `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/PRD.md`, then the newest `docs/handoffs/handoff-NN.md`. Before any screen work, also open the design pictures in `docs/design/` (see `CLAUDE.md`, section "UI work"). Older handoffs are history; their still-valid working notes are in `CLAUDE.md` and in the working notes of the newest handoff.
2. Ask the owner for `git status` and `git log --oneline -5` (two separate commands) to confirm the current state.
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

1. Ask the owner for `git status` and `git log --oneline -5` (two separate commands).
2. Update `docs/IMPLEMENTATION_STATUS.md`: what is done, the last commit hash, uncommitted work, and the exact next step.
3. Record any decision made in chat that is not yet in `docs/DECISIONS_AND_OPEN_ITEMS.md`.
4. Write a handoff prompt as `docs/handoffs/handoff-NN.md` containing: a short project summary, the read-first list from the top of this file, the current state, the next step, and anything awaiting verification (for example "Android tested, iOS untested").
5. The owner commits these files, then pastes the handoff prompt into the new session.