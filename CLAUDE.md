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

## Handoff
When the owner says "handoff" (or a usage limit is near), follow the "Handoff protocol" in `docs/RECOVERY.md` completely, including its last step: in the same reply give him the upload command `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1` (he runs it from the repo after committing the handoff files; the script creates the next `Downloads\cubemeet-uploadN` folder with CLAUDE.md, the docs, the NEWEST handoff and every design picture, readme and reference page). Never hand-write another upload list: the script picks the files itself, so it stays correct when a phase adds pictures.

## Documentation to keep updated
`README.md`, `CLAUDE.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md`, `docs/ROADMAP.md`, `docs/RECOVERY.md`.

## PowerShell notes (owner's machine)
- Create files with single-quoted here-strings and `[IO.File]::WriteAllText("$PWD\path", $content)`. Never put backticks inside a double-quoted string: a backtick followed by n becomes a new line, which once corrupted a CLAUDE.md edit.
- Plain `>` redirection in older PowerShell writes UTF-16. Capture output and write it with WriteAllText (see the types command in docs/ARCHITECTURE.md).
- After a scripted edit, check `git diff --stat` and `git diff <file>` before committing: the line counts catch silent mistakes.
- Ask the owner to paste only the last lines of a long error, never keys or tokens (even local ones).

## Working style details (merged from handoffs 05, 10, 11, 12 and 13)
- Ask ONE fact per question and number the questions (count them correctly before announcing a total). Renz answers short, specific questions well, but answers a multi-part question with one word, and a plain "all good" has hidden details before: ask for exact one-line facts. For a single choice, use short tappable questions.
- When asking for several outputs, number them. He sometimes sends only some of them, so re-ask the missing ones briefly. He often commits before reporting his checks and tests quickly.
- Say clearly WHERE each snippet runs: PowerShell in the repo folder, the Supabase dashboard SQL Editor in the browser, or elsewhere.
- Do not re-ask approved decisions. Give `git status` and `git log --oneline -5` as two separate commands; when files are untracked also use `git status`, because `git diff --stat` does not show them.
- Stage files by NAME so the untracked `a.out` in the repo root is never committed. The LF to CRLF warnings from Git are harmless. Prettier config: LF line endings, print width 100.
- Renz once uploaded a text file containing only a file name instead of downloading a file card. Say plainly: "download the file card, it lands in Downloads".
- Uploaded repo files may arrive only in part (some of `PRD.md`, the decisions file, `CLAUDE.md` and the handoffs were missing in earlier sessions). Check what you have, list `/mnt/user-data/uploads` and read from disk before asking him to paste anything.
- Search the web for facts that change (provider limits, Supabase and Expo docs) before relying on memory.

## Delivery pattern
- New or replaced files: create them, present them as file cards (Renz downloads them into Downloads), then give ONE PowerShell block: `$dl = Join-Path $env:USERPROFILE "Downloads"`, `$root = (Get-Location).Path`, `Test-Path` on the new destinations (expect False), `Move-Item -Force -LiteralPath "$dl\name" -Destination (Join-Path $root "path")`, then `npx prettier --write` on the files, `npx tsc --noEmit`, `npx expo lint`, `git diff --stat` and `git status`.
- Edits to existing files: a guarded `.ps1` delivered as a file (changes the text only when each needle occurs exactly once, prints OK or SKIPPED, remembers CRLF, writes UTF-8 without BOM), run with `powershell -NoProfile -ExecutionPolicy Bypass -File "$dl\name.ps1" -RepoPath (Get-Location).Path`. One docs script per finished step. A tiny edit can be a short guarded one-liner. A multi-line script PASTED into the console does NOT stop after `throw`, so never rely on that.
- A multi-line `if` / `elseif` / `else` pasted into the console breaks: each line runs on its own and `elseif` is not recognized. Give such a step as ONE line with semicolons, or as a `.ps1` file.
- PowerShell variable names are NOT case sensitive: `$crlf` and `$CRLF` are the same variable (this broke a docs script once). Use distinct names.
- A single-quoted here-string cannot contain another one (its closing line ends it). Never put triple backticks inside a code block you give him, and never put backticks inside double-quoted PowerShell strings.
- Tiny one-line edits (owner request, session 45): give `Edit-One 'old text' 'new text'` after naming the file once with `$EditTarget = "path"`. `Edit-One` is a PowerShell function the owner pastes into his console or profile: it changes the file only when the old text occurs exactly once, prints OK or SKIPPED, keeps the line endings and writes UTF-8 without BOM. Double a single quote inside the text. Multi-line changes stay whole-file replacements or a guarded script.
- After adding a route or changing `tailwind.config.js`: stop the dev server, run `npx expo start -c`, then run `npx tsc --noEmit` in a second terminal (typed routes are regenerated by the dev server).
- Hosted function tests run from a script that reads `.env` into variables and never prints the key. Secrets (Gmail app password, keys) are typed only into a `Read-Host -AsSecureString` prompt or the dashboard, never into chat.

## UI work
- Before any UI work, READ all the design skills: `frontend-design`, `impeccable` (`SKILL.md`, `reference/craft-floor.md`, `layout.md`, `typeset.md`, `operate.md`, `android.md`, `ios.md`), `design-system`, `brand`, `ui-ux-pro-max` (with `references/pro-rules.md`), and tell Renz which were used. Their scripts cannot run here: apply the rules by hand. Show mockups in chat first for new patterns (a screen that reuses an approved pattern may skip this).
- Rules: Operate mode (familiar patterns, fixed type scale), no hard offset shadows, no nested cards, no eyebrow labels, no emoji icons, sentence-case copy, 4 px-based spacing, 44 px touch targets, 4.5:1 contrast, color never the only signal. Headings use Bricolage Grotesque, body uses Instrument Sans. Light mode only.
- Components in `src/components/ui`: `Button` (variants primary, secondary, tonal and danger, props `loading` (hides the label), `disabled`, `icon` and `large`), `TextField` (props `error`, `invalid`, `success`, `hint`, `counter`, `isPassword`, `inputRef`; pass `multiline` for a taller field), `FormError`, `CheckboxField`, `RuleChecklist` (props `rules`, `failed`), `BackHeader` (optional `title`), `ScreenHeader`, `Avatar` (prop `name` and optional `path`; the picture covers the initial), `SettingsGroup` and `SettingsRow`. Reuse them. Components needing plain color strings keep mirrored constants (`ink`, `error`, `success`, `primary`).
- Design pictures (MANDATORY, do it without being asked): the approved screen pictures are in `docs/design/`, one set per phase, each with its own readme that says which screen each picture shows. Phase 3: `01-communities-list.png` to `04-create-edit-form.png` with `README-design-reference.md`. From Phase 4 on the files are named `pN-NN-name.png` with `README-design-reference-pN.md` (for example `p4-01-notifications.png` and `README-design-reference-p4.md`), so names never collide in a flat upload. List `docs/design/` and `/mnt/user-data/uploads`, read EVERY `README-design-reference*.md`, and look up the screen you are about to build in them. Before building ANY screen that has a picture, open the pictures yourself and follow the written rules in `docs/DECISIONS_AND_OPEN_ITEMS.md` where a picture differs (the newest section wins; the pictures can show older sizes). Check the decisions file before asking a design question: approved answers (own heading row on the list, 68 px emblem on list and detail, 22 px name and 44 px circles on list and detail) are not asked again. A screen with no picture needs a mockup in chat first.
- Style of the in-app screens (profile, settings), approved 8 Dec 2026: tonal, no outlines on content. White groups with rounded corners on the `surface` grey, faint dividers (ink at 8 percent), tonal buttons (light blue fill, blue text), the ink line under the header stays, text fields keep a visible gray border. Do not add dark ink outlines around groups or avatars. Details in `docs/DECISIONS_AND_OPEN_ITEMS.md`, section "Profile and settings design".
- Lint rules: `react-hooks/set-state-in-effect` (do not call a state setter directly in an effect body; set state inside a promise or timer callback, or derive values while rendering) and `react/no-unescaped-entities` (write `&apos;` for an apostrophe in JSX text).

- Phase 4 pictures (owner decision, 9 Dec 2026): the owner already HAS the PNG designs of every Phase 4 screen but sends them ONE AT A TIME, only when that screen is about to be built (sending all at once costs too many tokens). Never ask for all of them, never redraw a Phase 4 screen as a mockup, and never build a screen without its picture. Ask for the next picture when the previous screen is built, confirmed and committed. Each received picture gets a row in `docs/design/README-design-reference-p4.md`. Where a picture and the written decisions differ, the written decisions win. One exception (9 Dec 2026): the See all friends screen has no picture because the owner no longer had it; it was designed in chat and approved, and the decisions file is its record.

## Environment notes
- `supabase/config.jsonc` is the config file. `npx supabase start` does NOT serve Edge Functions: run `npx supabase functions serve` in a second terminal when testing a function locally (the first call is slow). `npx supabase status -o json` has `PUBLISHABLE_KEY`, `SECRET_KEY`, `SERVICE_ROLE_KEY` and `API_URL`; read them in a script and never print them. `npx supabase start` prints keys: run it as `npx supabase start *> $null` when the output is not needed.
- CLI v3 flags: a bare `db push` or `migration list` targets the LOCAL stack. For hosted use `--remote=nkajmynmcusknfmgwlgj` (attach the value with `=`), for example `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`. `npx supabase functions deploy <name>` is remote only and uses the linked project. Hosted changes ask for confirmation. The first hosted CLI call often fails with `TransportError`: run the same command again.
- NEVER run `npx supabase config push` without reading `npx supabase config diff` first (17 differences; the hosted SMTP block exists only on hosted). Hosted auth settings are changed by hand in the dashboard.
- Calling a hosted function from a script works with only the `apikey` header set to the publishable key (`.env` has `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`).
- Day to day run only `npx expo start -c`, because the app uses the hosted project. The local Supabase stack is a test bench for new migrations and their SQL tests before each hosted push; stop it with `npx supabase stop` when not testing.
- Local confirmation emails appear in Mailpit at `http://127.0.0.1:54324`.
- Renz's PowerShell history is shared with other projects (PisoPulse), so old `delete-account` deploys and `pnpm` lines in it are not CubeMeet.
- 6 npm audit vulnerabilities exist from the Expo template; never run `npm audit fix --force`.
- Emulator-only: a "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. If `npx supabase start` fails pulling `postgrest:v17.1`, see `docs/ARCHITECTURE.md`.

## Standing design brief
Owner request (9 Dec 2026), applies to every NEW design or redesign by default, without being asked again. His words: "make it modern/colored to avoid looking plain/dull. get inspiration from modern apps. still use your design skills. make sure to use hierarchy, grouped categories for organization, icons (but dont overuse icons). you can use gradients."
- In practice: use the colored gradient header, clear hierarchy and grouped sections.
- Where it differs from the older tonal style above (for example the ink line under a header), this brief wins for new designs. Contrast 4.5:1 and the other UI rules still apply.
- Show the mockup in chat first and get approval. Already built screens are not restyled without being asked.

## Screen pictures: one at a time
Owner rule (9 Dec 2026), for every phase and slice: the owner sends screen pictures ONE AT A TIME. Ask for the picture of the screen about to be built, build it, get his confirmation and the commit, then ask for the next. This avoids spending tokens on all pictures at once and overrides any instruction to upload or open them all.

## Corner radius scale
Owner rule (9 Dec 2026), for every NEW screen, sheet and dialog, without being asked: sheet top corners 28, cards and groups 16, input boxes and anything nested in a padded card 10, icon tiles about 22 percent of their side, circles and the confirm pill fully rounded; an inner shape is the outer radius minus the padding (concentric). A reference picture with rounder corners does not win. Older screens are restyled only when the owner asks. Details and the list of older radii: `docs/DECISIONS_AND_OPEN_ITEMS.md`, section "Corner radius scale, general rule".

## Card shadow
Owner rule (9 Dec 2026, session 48), for every NEW card, group and row card, without being asked: `boxShadow: "0px 2px 5px rgba(11, 31, 102, 0.08)"` with `borderCurve: "continuous"`, no outline. Import the shared constant `CARD_SHADOW` from `@/components/ui/card-shadow` instead of writing a new value. Older screens keep their own shadows until the owner asks for a retrofit. Details: `docs/DECISIONS_AND_OPEN_ITEMS.md`, section "Card shadow, general rule".
