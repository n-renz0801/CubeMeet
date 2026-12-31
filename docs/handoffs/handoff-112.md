# CubeMeet handoff 112 (31 Dec 2026): faster tabs (R19) are built

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R19 are built. R20 to R23 are planned and approved.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/plan-r20-r23.md`: "What people see", "Order" and R20 only

## State
- R19 changed only code: no package, no database change. It is not on the web version or in the APK yet; the APK of R20 brings it.
- Opening another tab: from 400 to 900 ms down to about 50 to 80 ms (Expo Go on the emulator, production bundle, 150 ms network delay). The first opening of Mine or Finished is as before, going back to a part is quick.
- How it works: `src/lib/changes.ts` (counts every write), `use-refresh-on-return.ts` (30 seconds), `auth-storage.native.ts` (login kept in memory), `home-screen.tsx` (loads the other tabs), `use-cubemeets-list.ts` (keeps rows).
- A new database function that only reads must match the read names in `changes.ts` (`list_*`, `get_*`), else every tab reads again after it.

## FIRST
Run `git status; git log --oneline -5`. R19 is on GitHub on `redesign/arena`, not in `main`.

## Next: R20, before 14 January 2027
The download link on the page stops working on that date. Renz first makes a free Firebase project (guide them); the service account key never goes in the repo or the chat. Then Figma on a new page, for approval, before any code.

## Fixed after R19 (Android)
- The tall blue button on empty pages: only a `Button` with `grow` stretches in height now.
- A name losing its last word on Profile: centered tight text needs `self-stretch`, or Android measures it too narrow.

## Working notes
- `.env` points to HOSTED: override the URL and key for the test command only, and export with `--clear` before every deploy.
- The emulator and Metro together need much memory: use `--max-workers 2`, and run lint and the type check without them.
- `eas` can fail with ECONNRESET: force IPv4 or run it again.
- Short answers, one question at a time. Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
