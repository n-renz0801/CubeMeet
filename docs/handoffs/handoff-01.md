# CubeMeet handoff 01 (3 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules and how the owner, Renz, wants to be guided)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md`
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, and `docs/PRD.md` (full requirements) when a phase needs them

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC). No custom API, no worker, no paid hosting. It is a full restart; nothing from the old implementation is reused. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Expo Go 57.0.9, Supabase project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit: 940ff63
- Uncommitted files at that moment:  M docs/DECISIONS_AND_OPEN_ITEMS.md;  M docs/IMPLEMENTATION_STATUS.md
- Done: Phase 0 and most of Phase 1 (see IMPLEMENTATION_STATUS.md). The four-tab navigation with notification bell works on the Android emulator.
- In progress: Step 26, installing the Sticker fonts. Result not reported. Verify first with `dir node_modules\@expo-google-fonts` and `git status --short`.

## Next steps, in order
1. Confirm the fonts are installed (Bricolage Grotesque and Instrument Sans). List the real exported font names from the package folders before writing code.
2. Write the Sticker design tokens in `tailwind.config.js` and load the fonts in `src/app/_layout.tsx` with `useFonts` and `SplashScreen.preventAutoHideAsync` / `hideAsync`.
3. Restyle `ScreenHeader` and the tab bar to Sticker; show visual options in chat before bigger visual changes.
4. First database migration and the base RLS pattern with SQL tests. Explain the RLS pattern to Renz before writing SQL. Remember Supabase CLI v3 is local by default: hosted commands need `--remote`.
5. Generated database types, then a web check.

## How Renz wants to work
- One small step at a time, with exact commands, exact file paths and complete file contents. Wait for the result before the next step.
- Create files with PowerShell here-strings (single-quoted `@' ... '@` with `[IO.File]::WriteAllText`). Browser downloads of generated files did not work for him. Never put triple backticks inside a code block you give him, because it breaks the formatting.
- End every step with a "Please send me" list and a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as two separate commands.
- Verify versions and APIs against current docs before using them (Expo, NativeWind and Supabase change often). Ask to see an existing file before replacing it.
- Never ask for secrets (database password, keys, tokens). `.env` stays out of Git.
- Do not re-ask approved decisions. "Go with your recommendations" means approved. Ask one question at a time.
- Use all available design skills for UI work. Light mode only.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. Not caused by the app.
- iOS and web untested. Typed routes need a dev server restart after adding a route.