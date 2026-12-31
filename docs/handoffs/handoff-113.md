# CubeMeet handoff 113 (31 Dec 2026): R20 is online, two tests left

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R19 are built, R20 is online with two tests left, R21 to R23 are approved.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. `docs/plan-r20-r23.md`: R20 and its line under "Verification"

## State
- Built: `src/features/updates` (notice, download, "up to date", small updates), the card and version number in Settings, `public/version.json` (1.1.0), `app.json` and `eas.json`, the lasting link in `site/index.html` and `src/lib/site.ts`.
- `google-services.json` is in the folder and right (not secret, belongs in git). Renz uploaded the service account key to expo.dev on 31 Dec 2026 (used from R21).
- Tested in Expo Go on the emulator with a stand-in server: question once per version, first-time line, bar, cancel, lost connection, missing file, Later, finished file after a restart, the card, "up to date".
- Not testable in Expo Go: Android's install window (it got the file and refused, because Expo Go has no install permission), small updates.
- APK 1.1.0 (versionCode 6): EAS build `4397685d-520f-436d-b816-70da855bd26f`. Installed over 1.0.0 on the emulator: still logged in (Renz's own account, live data: only look), cube on Home at 8 of 8 starts, version in Settings.
- Lint, type check, formatting and web export pass. `expo-doctor` 19 of 21: masked-view is unmaintained (comes with expo-router), and one check had no network.

## Online since 31 Dec 2026
- Commit `9fb5e7d` on `redesign/arena` (not in `main`), GitHub release `v1.1.0` with `CubeMeet.apk`, web with `version.json` 1.1.0, download page (`gh-pages`) with the lasting link. The 14 January deadline is met.
- `gh` is logged in on this computer: releases can be made from here, each with Renz's yes.

## FIRST
`git status; git log --oneline -5`.

## Next, each with Renz's yes
1. A small `eas update` to 1.1.0: there at the next start after it was fetched, and after 30 minutes away.
2. The whole way in the app with a real newer APK: Android's install window, its permission, "up to date".
3. Merge into `main`.
Then R21.

## Working notes
- `.env` points to HOSTED: override the URL and key for the test command only, and export with `--clear` before every deploy.
- Emulator and Metro together ran the computer out of memory after about 40 minutes. Keep it short, `--max-workers 2`, close the emulator before lint, type check or export.
- The emulator froze before the test account `updtest` was logged out. It is deleted from the local database; Expo Go may still list it: log it out there.
- `eas` can fail with ECONNRESET: force IPv4 or run it again. Download an APK with Windows' `curl.exe -4`.
- Short answers, one question at a time. Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
