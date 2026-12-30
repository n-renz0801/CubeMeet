# CubeMeet handoff 108 (30 Dec 2026): R15 is built, next is R16

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" is built (R1 to R12). Additions: times in order (R14, built), Competitive and Casual (R15, built), private ones with links and QR codes (R16, R17). R18 puts the web version online.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: page 11 and D17. `docs/ROADMAP.md`: R16 to R18
3. The approved plan, with files and functions per step: `C:\Users\Renz\.claude\plans\here-are-some-more-zany-rossum-of-527d3170-d1b0-403a-9477-0a420cc2f876.md`

## State
- LOCAL database only: `20261231100000_attempts_in_order.sql` (D15) and `20261231110000_cubemeet_kind.sql` (D16). The app now READS `kind`: with the hosted database as it is, a Cubemeet's page and profiles do not load. Put both on hosted (dry run first, with Renz's yes) before using this app version there. The old app keeps working with the new database.
- `src/features/cubemeets/kind.tsx` has both kinds and `MeetLabels`, the only part that draws labels: add the lock there (also `LabelsAndEvents`, the last line of rows). `kind-tiles.tsx` is the choice.
- After the start the tiles are gone from Edit; Details still says the kind.
- Seen on the web at 320, 360 and 390 wide, not on Android.
- Branch `redesign/arena`. Check with git whether R14 and R15 are committed and pushed.

## FIRST
Run `git status; git log --oneline -5`. Then start R16; ask before its migration.

## Next: R16, private Cubemeets and communities (D17)
- A Private switch under Community in the Details step, a third answer in "Who can join", the lock in the labels, and the private page. `lock` then means private and nothing else.

## Still open
iOS, a real screen reader, the last two hosted test accounts (section 12 of the decisions).

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only.
- No typecheck, lint or first Metro bundle beside the emulator. Delete test accounts before `npx supabase test db`.
- Changing a function's returned columns needs `drop function` and new grants; `public_cubemeets.test.sql` checks the exact columns visitors get.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
