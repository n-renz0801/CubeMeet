# CubeMeet handoff 109 (30 Dec 2026): R16 is built, next is R17

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" is built (R1 to R12). Additions: times in order (R14), Competitive and Casual (R15) and private ones (R16) are built; links and QR codes are R17. R18 puts the web version online.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/SCREENS.md`: page 11 and D18. `docs/ROADMAP.md`: R17, R18
3. The approved plan, with files and functions per step: `C:\Users\Renz\.claude\plans\here-are-some-more-zany-rossum-of-527d3170-d1b0-403a-9477-0a420cc2f876.md`

## State
- D17 (`20261231120000_private.sql`) is on the LOCAL database. Check hosted with `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`: the R16 app code needs it there.
- D17 already has the tables for links: `share_links` (the codes) and `link_access` (who opened one). Nothing writes to them yet: until R17 nobody new can get into a private Cubemeet or community, except by an invitation to the community.
- `src/features/sharing/` has the private page and its two reads. `PrivateLabel` and `MeetLabels` in `cubemeets/kind.tsx` are the only parts that draw the lock label.
- `CubemeetRecord.ownPrivate` is the Cubemeet's own switch, `isPrivate` also counts a private community.
- Branch `redesign/arena`, not merged into `main` since R14.

## FIRST
Run `git status; git log --oneline -5` and the migration list above. Then start R17; ask before its migration.

## Next: R17, links, QR code and sharing (D18)
- Functions to get, renew, open and preview a link; the share sheet with the QR code, the page a link opens (11.20, 11.21), sharing a community (11.24).
- A QR code may need a package: ask first.

## Still open
iOS, a real screen reader, the last two hosted test accounts (section 12 of the decisions).

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only.
- No typecheck, lint or first Metro bundle beside the emulator. Delete test accounts before `npx supabase test db`.
- Changing a function's returned columns or arguments needs `drop function` and new grants.
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
