# CLAUDE.md — Permanent instructions for Claude sessions on CubeMeet

CubeMeet is a platform for organizing and running cubing (mainly speedcubing) competitions and meetups, for Android, iOS and web, from ONE Expo codebase. Full requirements: `docs/PRD.md`. Read `docs/IMPLEMENTATION_STATUS.md` and `docs/DECISIONS_AND_OPEN_ITEMS.md` before doing any work. Also follow `AGENTS.md` (Expo's own rules for AI assistants).

## Stack (approved, do not change without asking)
- Expo SDK 57, Expo Router, React Native, TypeScript (strict)
- NativeWind 4.2.6 + Tailwind CSS 3.4.17 (NOT NativeWind v5, NOT Tailwind 4)
- Supabase: Postgres, Auth, Storage, Realtime, RLS, RPC functions, Edge Functions only when needed
- Supabase CLI v3, installed as a dev dependency: run it as `npx supabase ...`
- Windows laptop, VS Code, Android Studio emulator (Medium_Phone), Expo Go 57.0.9

## Architecture rules
- The app talks directly to Supabase with `supabase-js`. No custom API server, no background worker, no Next.js, no monorepo, no paid hosting.
- Authorization lives in the database: RLS on every table, `security definer` functions/RPC for atomic or privileged operations. Client-side checks are never the only protection.
- Never put service-role or secret keys in the app. The app only uses the publishable key.
- Results and rankings are computed from solves in SQL, so corrections recalculate automatically.
- Global one-time-use scramble uniqueness is enforced by a database unique constraint. Used scrambles are never deleted or reused.
- Scrambles come from TNoodle. First approach: pre-generate offline (local or GitHub Actions) and import. A separate service only if a concrete requirement demands it. Check TNoodle's license before choosing.
- Routes live in `src/app/`. Everything else (features, components, lib, types) lives in `src/` outside `src/app/`.

## Commands
- Install Expo-compatible packages: `npx expo install <package>` (never plain `npm install` for runtime packages)
- Start: `npx expo start -c` (use `-c` after changing `.env`)
- Lint: `npx expo lint`   Typecheck: `npx tsc --noEmit`   Doctor: `npx expo-doctor`
- Supabase CLI v3 is LOCAL by default. Every command that must reach the hosted project needs `--remote` (example: `npx supabase db push --remote`). `link` is unchanged.
- Never edit an applied migration. Add a new one.
- Local database: Docker Desktop must be running. `npx supabase start` / `stop`, `npx supabase migration new <name>`, `npx supabase migration up` (local), `npx supabase test db`. Every new table follows the security pattern in `docs/ARCHITECTURE.md`.
- Env vars: `EXPO_PUBLIC_SUPABASE_URL` (base URL only, no `/rest/v1`) and `EXPO_PUBLIC_SUPABASE_KEY` (publishable key). `.env` is git-ignored; `.env.example` is committed.

## How to work with the owner (Renz)
- One small step at a time. Give exact commands and exact file paths, and complete file contents. Wait for the result before the next step.
- Verify versions and APIs against current docs before using them. Do not trust memory for Expo, NativeWind or Supabase.
- Ask to see an existing file before replacing it. Never overwrite or delete important files without checking.
- End each step with a "Please send me" list. After each verified step, give a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as separate commands.
- Never ask for secrets (database password, keys, tokens) in chat.
- Ask one question at a time, only when really necessary. Do not re-ask approved decisions. "Go with your recommendations" means approved.
- Do not silently change product requirements. Flag contradictions before implementing them.
- Do not implement deferred features. Do not invent features.
- Work in phases. Per phase: explain, list DB changes, implement, test, run format/lint/typecheck/tests, fix, update docs, record done and remaining work.
- Prefer escapes for special characters in new code (for example `\u2013`).

## Documentation to keep updated
`README.md`, `CLAUDE.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/ROADMAP.md`, `docs/RECOVERY.md`.

## PowerShell notes (owner's machine)
- Create files with single-quoted here-strings and `[IO.File]::WriteAllText("$PWD\path", $content)`. Never put backticks inside a double-quoted string: a backtick followed by n becomes a new line, which once corrupted a CLAUDE.md edit.
- Plain `>` redirection in older PowerShell writes UTF-16. Capture output and write it with WriteAllText (see the types command in docs/ARCHITECTURE.md).
- After a scripted edit, check `git diff --stat` and `git diff <file>` before committing: the line counts catch silent mistakes.
- Ask the owner to paste only the last lines of a long error, never keys or tokens (even local ones).
