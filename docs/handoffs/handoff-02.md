# CubeMeet handoff 02 (3 Dec 2026)

You are continuing an in-progress project. Everything you need is in the repository, because nothing from the previous chat carries over.

## First, read in this order
1. `CLAUDE.md` (permanent rules, how the owner, Renz, wants to be guided, PowerShell notes)
2. `docs/IMPLEMENTATION_STATUS.md`, then `docs/DECISIONS_AND_OPEN_ITEMS.md`
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` (it contains the table security pattern and the local database workflow), `docs/RECOVERY.md`, and `docs/PRD.md` (full requirements) when a phase needs them

Then ask Renz for `git status` and `git log --oneline -5` as two separate commands before doing anything.

## Project in one paragraph
CubeMeet is a platform for organizing speedcubing competitions and meetups, for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 with Tailwind 3.4.17) talking directly to Supabase (Postgres, Auth, Storage, Realtime, RLS, RPC). No custom API, no worker, no paid hosting. Full restart; nothing from the old implementation is reused. Project folder: `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android Studio emulator Medium_Phone, Expo Go 57.0.9, Docker Desktop for the local Supabase stack, hosted Supabase project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last commit before this handoff: 236b877. The handoff commit comes after it, so `git log` should show a newer commit on top.
- The working tree was clean at 236b877.
- Done: Phase 0 and Phase 1 (see IMPLEMENTATION_STATUS.md): Sticker design tokens and fonts, restyled header and tab bar, local Supabase stack with a baseline security migration and RLS guard test, generated database types, table security pattern documented, web check.
- In progress: nothing.
- The baseline migration is applied to the LOCAL database only, not to the hosted project (deferred until Phase 2 needs it).

## Next steps, in order
1. Ask Renz to run this block and paste the output (it prints PRD sections 14, 15 and 18):

    $prd = Get-Content docs\PRD.md
    $start = ($prd | Select-String -Pattern "^## 14\." | Select-Object -First 1).LineNumber
    $end = ($prd | Select-String -Pattern "^## 16\." | Select-Object -First 1).LineNumber
    $prd[($start-1)..($end-2)]
    $s2 = ($prd | Select-String -Pattern "^## 18\." | Select-Object -First 1).LineNumber
    $e2 = ($prd | Select-String -Pattern "^## 19\." | Select-Object -First 1).LineNumber
    $prd[($s2-1)..($e2-2)]

2. Write the Phase 2 plan (Authentication and profiles) as text only, with no code and no SQL: what Phase 2 contains (only what the PRD already approves), the tables and RLS rules you propose using the pattern in ARCHITECTURE.md, how open item 6 (account deletion and keeping historical results as "Deleted User") and username-or-email login with an enumeration-safe lookup affect the phase, and any PRD gaps as questions, one at a time. Do not invent product decisions.
3. After Renz approves the plan: write the first migration and its SQL tests. Show the complete SQL and explain it before Renz runs anything. Work locally first (`npx supabase migration new`, `migration up`, `test db`), then regenerate the types.
4. Anything that touches the hosted project needs `--remote` and is a separate, deliberate step. Check the Supabase CLI v3 flags in the current docs first, and never ask for the database password in chat.

## Awaiting verification or decision
- iOS untested. On iOS 26 and later the system draws the tab bar background, so the NativeTabs `backgroundColor` has no effect there.
- Web works, but the four tabs appear at the top (open item 10). Decide before screens depend on the layout.
- Orange `#C2570C` has about 4.2:1 contrast on the `#F6F7F9` surface (open item 9).
- The unread badge on the bell has not been seen on screen (nothing passes `unreadCount`).
- Hosted push of the baseline migration (see above).

## How Renz wants to work
- One small step at a time, with exact commands, exact file paths and complete file contents. Wait for the result before the next step. He prefers all commands of a step in one copy-paste block.
- Create files with PowerShell single-quoted here-strings and `[IO.File]::WriteAllText`. Browser downloads of generated files did not work for him. Never put triple backticks inside a code block you give him, because it breaks the formatting. Never put backticks inside double-quoted PowerShell strings.
- End every step with a "Please send me" list and a git add/commit checkpoint. Give `git status` and `git log --oneline -5` as two separate commands. Check `git diff --stat` before committing scripted edits.
- Verify versions and APIs against current docs before using them (Expo, NativeWind and Supabase change often). Ask to see an existing file before replacing it.
- Never ask for secrets (database password, keys, tokens). `.env` stays out of Git. Ask for only the last lines of long errors.
- Do not re-ask approved decisions. "Go with your recommendations" means approved. Ask one question at a time.
- Show visual options in chat before bigger visual changes. Use all available design skills for UI work. Light mode only.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and a flickering wallpaper on Medium_Phone. Not caused by the app.
- Typed routes need a dev server restart after adding a route.
- If `npx supabase start` fails pulling `postgrest:v17.1`, move `supabase/.temp/rest-version` out of that folder (details in ARCHITECTURE.md).
- Docker Desktop must be running for the local database. Stop the local stack with `npx supabase stop` when not using it.