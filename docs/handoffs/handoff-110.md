# CubeMeet handoff 110 (31 Dec 2026): R17 is built, next is R18

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" (R1 to R12) and the additions times in order (R14), Competitive and Casual (R15), private (R16) and links with QR codes (R17) are built. R18 puts the web version online.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/ROADMAP.md`: R18. `docs/SCREENS.md`: page 11
3. The approved plan: `C:\Users\Renz\.claude\plans\here-are-some-more-zany-rossum-of-527d3170-d1b0-403a-9477-0a420cc2f876.md`

## State
- D17 (`20261231120000_private.sql`) and D18 (`20261231130000_share_links.sql`) were LOCAL only when this was written. The app code needs both on hosted.
- Sharing lives in `src/features/sharing`. Routes: `/join?code=` (private), `/cubemeet?id=`, `/community?id=` (public).
- `SITE` in `src/features/sharing/links.ts` is `https://cubemeet.expo.app`. The name is NOT reserved yet; if it is taken, change it there. On the web the app uses its own address.
- New package `uqr` (the QR code).

## FIRST
Run `git status; git log --oneline -5` and `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`. R17 may still wait for its commit, D17 and D18 for the push to hosted (ask, `--dry-run` first).

## Next: R18, the web version online
- Ask Renz to confirm the name and to log in to Expo themself. Deploying puts the app in public: ask first.
- Page titles and what a chat app shows of a link; `uqr` on the licenses page; the links in the Privacy text (`src/features/legal`).
- Then scan a QR code with a real phone.

## Still open
iOS, a real screen reader, the last two hosted test accounts (section 12 of the decisions).

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only.
- No typecheck, lint or first Metro bundle beside the emulator. Delete test accounts before `npx supabase test db`.
- Android cuts off an `Svg` that fills a card with `preserveAspectRatio` "slice": use a filled `View` around it and "none".
- Short answers, one question at a time. Ask before each package, migration, commit and push. Never touch `a.out`.
