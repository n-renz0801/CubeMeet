# CubeMeet

CubeMeet is a platform for organizing and running cubing (mainly speedcubing) competitions and meetups. One Expo codebase serves Android, iOS and web, all backed by the same Supabase project.

## Stack
- Expo SDK 57, Expo Router, React Native, TypeScript
- NativeWind 4.2.6 with Tailwind CSS 3.4.17
- Supabase (Postgres, Auth, Storage, Realtime, RLS), Supabase CLI v3

## Setup
1. Install Node 22.13 or newer, Git, VS Code and Android Studio (with an emulator).
2. Install dependencies:

        npm install

3. Copy `.env.example` to `.env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL` (base project URL only, no `/rest/v1`)
   - `EXPO_PUBLIC_SUPABASE_KEY` (the publishable key)

   Never commit `.env`, and never use a secret or service-role key in the app.
4. Link the Supabase CLI (once):

        npx supabase login
        npx supabase link --project-ref <project-ref>

5. Start the app (use `-c` after changing `.env`):

        npx expo start -c

   Press `a` for the Android emulator or `w` for web. Expo Go on the emulator must match SDK 57.

## Commands
- `npx expo lint` - lint
- `npx tsc --noEmit` - typecheck
- `npx expo-doctor` - check dependencies
- `npx expo install <package>` - install SDK-compatible packages
- `npx supabase db push --remote` - apply migrations to the hosted project (CLI v3 is local by default, so `--remote` is required)

## Documentation
- `CLAUDE.md` - permanent instructions for Claude sessions
- `docs/PRD.md` - product requirements
- `docs/SCREENS.md` - the final design: every screen by number, with its rule and its code
- `docs/ARCHITECTURE.md` - architecture and technical decisions
- `docs/IMPLEMENTATION_STATUS.md` - done, in progress and pending work
- `docs/DECISIONS_AND_OPEN_ITEMS.md` - approved decisions, open items, deferred features
- `docs/ROADMAP.md` - build order of the final design, and the earlier phases
- `docs/redesign-handoff.md` - how to build and test the final design
- `docs/RECOVERY.md` - continuing work in another session or account