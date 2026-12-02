# Recovery: continuing CubeMeet in another Claude account or session

1. Read in this order: `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/PRD.md`.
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
