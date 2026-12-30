# CubeMeet handoff 107 (30 Dec 2026): R14 is built, next is R15

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" is built (R1 to R12). Three additions follow: times in order (R14, built), Cubemeets that make no records (R15), private ones with links and QR codes (R16, R17). R18 puts the web version online.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: page 11 and D16. `docs/ROADMAP.md`: R15 to R18
3. The approved plan, with files and functions per step (step 3 is R15): `C:\Users\Renz\.claude\plans\here-are-some-more-zany-rossum-of-527d3170-d1b0-403a-9477-0a420cc2f876.md`

## State
- R14: `20261231100000_attempts_in_order.sql` is on the LOCAL database only. Put it on hosted (dry run first, with Renz's yes) before a new app version is used there: the new app works with the old database, but skipping is then only stopped by the app.
- App side in `src/features/cubemeets/entry/`: closed attempts, "Solve again", and the scrambles are read again after each save.
- "Solve again" past 17 seconds of inspection replaces the saved time with a DNF: Renz's decision, leave it.
- Seen on the web at 360 and 320 wide, not on Android.
- Branch `redesign/arena`. Check with git whether R14 is committed; nothing after `affaaa1` was when this was written, and `affaaa1` was not pushed.

## FIRST
Run `git status; git log --oneline -5`. Then start R15; ask before its migration.

## Next: R15, Competitive and Casual (D16)
- `cubemeets.kind`, default `competitive`, locked after the start. Casual stays out of records, marks and profile results, but is in the history.
- Two tiles in the Details step, one part that draws the labels, the start question says whether times count.

## Still open
iOS, a real screen reader, the last two hosted test accounts (section 12 of the decisions).

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only.
- No typecheck, lint or first Metro bundle beside the emulator. Delete test accounts before `npx supabase test db`.
- Tests that enter times must now go in order; a round where everyone has all times finishes by itself.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
