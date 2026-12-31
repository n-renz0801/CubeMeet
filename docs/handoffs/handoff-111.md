# CubeMeet handoff 111 (31 Dec 2026): the web version is online (R18)

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. The redesign "Arena" (R1 to R12) and the additions R14 to R18 are built. The roadmap has no next step yet.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/DECISIONS_AND_OPEN_ITEMS.md`: sections 10 and 12

## State
- Online: `https://cubemeet.expo.app`, Expo project `@renz0801/CubeMeet`, on the hosted database. How to deploy again: "Web" under Commands in `CLAUDE.md`.
- Titles: `src/components/web/page-head.web.tsx`. Link previews: `src/app/+html.tsx`. Address: `src/lib/site.ts`.
- Terms and Privacy have a new version (31 Dec 2026): links, private, and Expo as the host.
- In a phone browser: `#root` in `global.css` is `overflow: clip` (else the page jumps up to the focused field), `useWindowColor` colors the strip under the gesture bar, and the keyboard waits for a tap on getting in.

## FIRST
Run `git status; git log --oneline -5`. The R18 commit may still wait for its push to GitHub, and `redesign/arena` for its merge into `main` (ask).

## Next: ask Renz which one
- Scan a QR code and open a shared link with a real phone.
- "Before the app is shared" (section 12): the last two hosted test accounts and what they made.
- iOS, a real screen reader, the store builds.

## Working notes
- Testing without real data: `docs/redesign-handoff.md`. `.env` points to HOSTED: override the URL and key for the test command only, and export with `--clear` before every deploy.
- `eas` often fails with ECONNRESET on this computer: run it again.
- The browser pane has no real keyboard or gesture bar; only a phone shows those.
- "Add account" is for Android and iOS only (9.7).
- Short answers, one question at a time. Ask before each package, migration, commit, push and deploy. Never touch `a.out`.
