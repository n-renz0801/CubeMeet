# CubeMeet handoff 106 (30 Dec 2026): page 11 is approved, next is R14

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" is built (R1 to R12). Renz asked for three additions on 30 Dec 2026: times in order, private Cubemeets and communities with links and QR codes, and Cubemeets that make no records.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: page 11 and D15 to D18. `docs/ROADMAP.md`: R13 to R18
3. The full approved plan, with files and functions per step: `C:\Users\Renz\.claude\plans\here-are-some-more-zany-rossum-of-527d3170-d1b0-403a-9477-0a420cc2f876.md`

## State
- The plan is approved. R13: 27 screens on the new Figma page "Final 11 Kinds, private and links" (node 299-5). Renz approved them on 30 Dec 2026.
- Nothing of R14 to R18 is built. No migration has a yes.
- Branch `redesign/arena`: the motion work is committed (`affaaa1`), not pushed.

## FIRST
Run `git status; git log --oneline -5`. Then start R14; ask before its migration.

## Next: R14, times in order (D15)
- `save_solve` refuses a new result while an earlier attempt is empty (`earlier_attempt_empty`). Changing a saved one is always allowed. `delete_solve` stays as it is.
- `list_attempt_scrambles` returns the solved attempts and the first empty one. Another person's scramble shows at once: no cover, no "Show" button.
- App: `entry/attempts-row.tsx`, `entry/entry-sheet.tsx` ("Solve again" with the stopwatch), `solves-api.ts`.
- Tests first: rewrite `attempt_scrambles.test.sql`; old gaps must stay fillable.

## Still open from handoff 105
iOS, a real screen reader, the last two hosted test accounts (section 12 of the decisions).

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only.
- No typecheck, lint or first Metro bundle beside the emulator. Delete test accounts before `npx supabase test db`.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
