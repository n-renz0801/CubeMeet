# CLAUDE.md - Permanent rules for Claude sessions on CubeMeet

CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from ONE Expo codebase. Requirements: `docs/PRD.md`. Also follow `AGENTS.md` (Expo's rules for AI assistants).

## Which kind of session is this (read first)
- **Claude desktop app with this folder open** (used since 26 Dec 2026): read the newest `docs/handoffs/handoff-NN.md` first, it names the step to do. Edit files directly, run the commands and checks yourself and show the result. The rules below about uploads, file cards, `.ps1` files, clipboard commands and waiting for pasted output do NOT apply. Ask before each package, migration, commit and push. One roadmap step per session.
- **A chat without the folder**: everything below applies.

## Token budget rules
- Upload per session is ONLY: this file, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, the NEWEST handoff and `docs/RECOVERY.md`. Do not ask for more at the start.
- Everything else is read ON DEMAND, only when the task needs it: `docs/SCREENS.md` (the final design; only the page of the screen in hand), `docs/PRD.md` (only the section named in the handoff), `docs/ARCHITECTURE.md` (only for a new table or migration), `docs/ROADMAP.md`, `docs/redesign-handoff.md` (before building a screen).
- `docs/archive/` holds old, full-length history. NEVER upload or read it unless Renz asks or a decision cannot be found in the active files. If you need it, ask him to paste one section (`Select-String -Pattern "<words>" -Context 0,12 | Set-Clipboard`).

## Stack (approved, do not change without asking)
- Expo SDK 57, Expo Router, React Native, TypeScript (strict)
- NativeWind 4.2.6 + Tailwind CSS 3.4.17 (NOT NativeWind v5, NOT Tailwind 4)
- Supabase: Postgres, Auth, Storage, Realtime, RLS, RPC functions, Edge Functions only when needed
- Supabase CLI v3 as a dev dependency: `npx supabase ...`
- Windows laptop, VS Code, Android Studio emulator (Medium_Phone), Expo Go 57.0.9, Docker Desktop

## Architecture rules
- The app talks directly to Supabase with `supabase-js`. No custom API server, worker, Next.js, monorepo or paid hosting.
- Authorization lives in the database: RLS on every table, `security definer` functions/RPC for atomic or privileged operations. Client checks are never the only protection.
- Never put service-role or secret keys in the app; it uses the publishable key only.
- Results and rankings are computed from solves in SQL, so corrections recalculate.
- Global one-time scramble uniqueness is a database unique constraint; used scrambles are never deleted or reused. Scrambles are generated on the phone with cubing.js, or tapped or pasted in; TNoodle is never bundled (decisions 9.7).
- Routes live in `src/app/`; features, components, lib and types live in `src/` outside it.
- Future tables reference the PROFILE id, never the Auth user (profiles outlive Auth users).

## Commands
- Runtime packages: `npx expo install <package>` (never plain `npm install`).
- Start: `npx expo start -c` (also after changing `.env`, adding a route or changing `tailwind.config.js`; then run `npx tsc --noEmit` in a second terminal).
- Checks: `npx expo lint`, `npx tsc --noEmit`, `npx expo-doctor`, `npx prettier --write <files>` (LF, width 100).
- Supabase CLI v3 is LOCAL by default. Hosted needs `--remote=nkajmynmcusknfmgwlgj` (attach with `=`), e.g. `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`. `functions deploy` is remote only. The first hosted call often fails with `TransportError`: run it again.
- Never edit an applied migration; add a new one. Local DB: Docker running, `npx supabase start | stop`, `migration new <name>`, `migration up`, `test db`. New tables follow the pattern in `docs/ARCHITECTURE.md`. Regenerate types after each schema change: `$typesOut = npx supabase gen types 2>$null`, join the lines with LF and write `src/types/database.types.ts` with `[IO.File]::WriteAllText` (UTF-8 without BOM). Do NOT pass `--schema public`: it drops the `graphql_public` block. Check `git diff --stat` shows only added lines, then `npx tsc --noEmit`.
- NEVER run `npx supabase config push` without reading `npx supabase config diff` first. Hosted auth settings are changed by hand in the dashboard.
- Web: `npx expo export --platform web --clear` (without `--clear` the bundle can keep the local database of an earlier test), check it for `127.0.0.1`, then `npx eas-cli@latest deploy` (preview) or `--prod`. Ask before each deploy.
- Small update (JavaScript only, same `version`): `npx eas-cli@latest update --channel preview --environment preview`. A new native package or `app.json` change needs a new APK.
- New APK, in this order: raise `version` in `app.json`; build (`preview`); GitHub release with the file `CubeMeet.apk`; check that the lasting link gives the new file (it lags a little); THEN the same number in `public/version.json` and deploy the web. The other way round the notice offers the old file.
- Env vars: `EXPO_PUBLIC_SUPABASE_URL` (base URL, no `/rest/v1`) and `EXPO_PUBLIC_SUPABASE_KEY` (publishable key). `.env` is git-ignored.
- `npx supabase start` does NOT serve Edge Functions: use `npx supabase functions serve` in a second terminal. Use `npx supabase start *> $null` when output is not needed (it prints keys). Local mail: Mailpit `http://127.0.0.1:54324`.
- Never run `npm audit fix --force` (6 template vulnerabilities). Renz's PowerShell history is shared with PisoPulse: ignore old `delete-account` and `pnpm` lines.

## How to work with Renz
- One small step at a time. Exact commands, exact paths, complete file contents. Wait for the result. Say WHERE each snippet runs (PowerShell in the repo, Supabase dashboard SQL Editor, emulator).
- Verify versions and APIs against current docs; do not trust memory for Expo, NativeWind or Supabase. Search the web for facts that change.
- Ask to see an existing file before replacing it. Never overwrite or delete important files unchecked. Check `git diff` of an uncommitted file BEFORE replacing it (he edits files himself).
- Ask ONE question at a time, numbered; use tappable questions (`ask_user_input_v0`) for single choices. He answers "all good" and one word: ask for exact one-line facts, name the exact command, and re-ask missing outputs briefly. He often commits before reporting.
- Do not re-ask approved decisions ("go with your recommendations" = approved). Do not silently change requirements; flag contradictions. Do not build deferred features or invent features.
- Never ask for secrets in chat; ask only for the last lines of a long error. When he asks for an opinion, give it before offering to build.
- Per slice: explain, list DB changes, implement, test, format/lint/typecheck, fix, update docs.
- End each step with a "Please send me" list, then a git checkpoint as ONE chained command, staging files BY NAME (never the untracked `a.out`): `git add <names>; git commit -m "..."; git status; git log --oneline -5` (plain `git commit -m`, no trailers). The push is its own command. Never list an already staged deleted file in `git add` (it aborts the whole command). LF to CRLF warnings are harmless.
- If a request breaks an earlier rule, say so, then follow his request. If you make a design choice yourself, say so plainly.

## Delivery pattern
- New or replaced files: create them as file cards (Renz downloads them), each with a prefix NEW to the session (Downloads can hold old files of the same name). Then ONE PowerShell block: `$dl = Join-Path $env:USERPROFILE "Downloads"`, `$root = (Get-Location).Path`, `Test-Path` on destinations (expect False), `Move-Item -Force -LiteralPath`, `npx prettier --write`, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat`, `git status`. Say plainly: "download the file card, it lands in Downloads".
- Edits to existing files: a guarded `.ps1` file (changes text only when each needle occurs exactly once, prints OK or SKIPPED, keeps CRLF, UTF-8 without BOM), run with `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`. Tiny edits: `$EditTarget = "path"` then `Edit-One 'old' 'new'` (a function Renz pasted into his console; double a single quote inside the text).
- After any scripted edit run `git --no-pager diff --stat` and look for big deletions (restore with `git checkout`).
- Multi-line `if/elseif/else` pasted into the console breaks: give ONE line with semicolons, or a `.ps1`. A pasted script does not stop after `throw`.
- PowerShell variable names are case-INSENSITIVE (`$crlf` = `$CRLF`): use distinct names. Create files with single-quoted here-strings plus `[IO.File]::WriteAllText("$PWD\path", $content)`; a single-quoted here-string cannot contain another; never put backticks inside double-quoted strings or triple backticks inside a code block you give him. `>` redirection may write UTF-16: use WriteAllText.
- Files with brackets (`[id].tsx`): move with `[IO.File]::Move`, create the folder first, leave them out of the prettier list, stage the FOLDER. New routes use query parameters instead.
- Source files are NOT in the upload. To read code ask for ONE clipboard command: `$files = @("path1","path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard` (`Set-Clipboard` keeps the old content when input is empty).

## Handoff
When Renz says "handoff" (or a limit is near), follow the "Handoff protocol" in `docs/RECOVERY.md`. SIZE CAPS (check with `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\check-doc-size.ps1` before the upload command): handoff 4 KB, status 6 KB, decisions 28 KB, this file 14 KB. A handoff holds only: one-paragraph project summary, current state, the FIRST command to ask, the next slice, a few working notes. No per-screen specs and no verification lists (those live in the status file). If a file is over its cap, condense it in the same reply (replace finished items by one line, move old text to `docs/archive/`).
Then give: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1` (it creates the next `Downloads\cubemeet-uploadN` folder; it must NOT copy `docs/archive/`). Never hand-write an upload list. In the desktop app skip this command: the next session reads the folder.
If a usage limit ended a session before a handoff, rebuild state from `git status`, `git log --oneline -5` and his console log, and record only what was verified.

## Docs to keep updated
`README.md`, `CLAUDE.md`, `docs/PRD.md`, `docs/SCREENS.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/ROADMAP.md`, `docs/RECOVERY.md`.
Keep the three active docs SHORT (caps above): never append a dated "session N" section; EDIT the current rule or REPLACE the finished item with one line, and move old text to `docs/archive/`. Do not record choices as "(mine, unconfirmed)" paragraphs: record the final rule only.

## Design (owner, 27 Dec 2026)
- The whole app is redesigned and final ("Arena"). Build from the Figma pages named "Final" and `docs/SCREENS.md`, which gives every screen a number, a rule and its code. Never change an older Figma page; a new idea gets a new page.
- Every screen is rebuilt (R1 to R11 of `docs/ROADMAP.md`); R12 is the checks. A rule marked **NEW** in the decisions file is not in the code yet. Ask before each migration (D1 to D14).
- Design is led by the installed skills, not by fixed visual rules in this file. The earlier visual rules (Scoreboard brief, no mockups, color, type, corner, shadow and icon rules) are withdrawn; where other docs or handoffs repeat them, treat them as history.
- Use together: `impeccable`, `ui-ux-pro-max`, `mobile-taste-skill` (for React Native), the other installed design skills that fit the task, and `no-ai-slop` for interface copy. Load the ones the task needs in full.
- A screen that is not in Figma yet is drawn there first, on a new page, and approved before it is built. Mobbin helps for reference (its MCP needs a paid plan).

## UI code facts (today's code)
- Components in `src/components/ui`: `Button` (primary, secondary, tonal, danger, danger-main, stage, glass; `loading` hides the label, `disabled`, `icon`, `large`, `small`, `grow`; a pill), `TextField` (`error`, `invalid`, `success`, `hint`, `counter`, `isPassword`, `inputRef`, `multiline`), `FormError`, `LogoMark`, `Sheet`, `SectionHeading`, `StateBlock`, `SearchField`, `ConfirmDialog` (+ `useConfirmAction`), `SegmentedControl`, `AnswerButtons`, `Avatar` (`name`, `path`), `Page`, `Stage`, `Toolbar`, `RoundButton`, `ListRow`, `Tile`, `TileRow`, `Switch`, `Note`, `Icon`, `Title`. Hooks there: `usePullRefresh`, `useCopy`, `useDiscardGuard` (every form with a Save button). Sharing is always `ShareSheet` from `@/features/sharing`. Reuse them. Plain color strings come from `@/theme/colors`.
- `inlineRem: 16` in `metro.config.js` makes `h-11` 44 px on phones and web alike. After changing it run `npx expo start -c`.
- Every screen uses `Page` (stage or toolbar, column, footer, keyboard, pull to refresh, `outOfDate`; `list` for a long list) and the `type-*` text classes; getting in is one screen, `src/features/auth/getting-in`. Never copy that code into a screen. The app icon and splash come from `python scripts/build-icons.py`. See "The look in code" and "The parts" in `docs/redesign-handoff.md`.
- Motion and haptics are the same everywhere: `@/theme/motion` (`times`, `curves`), `@/lib/feel` and the shared parts (`Overlay`, `Presence`, `Arrive`, `usePressed`, `useThumb`, `Fill`, `EventChip`). A screen never writes its own; see "Motion and haptics" in `docs/redesign-handoff.md`.
- Lint: `react-hooks/set-state-in-effect` (set state in a promise or timer callback, or derive while rendering), `react/no-unescaped-entities` (`&apos;`), `react-hooks/exhaustive-deps` (no unnecessary deps). Prefer `\u2013`-style escapes for special characters in new code.
