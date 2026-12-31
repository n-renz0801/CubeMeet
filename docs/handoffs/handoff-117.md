# CubeMeet handoff 117 (31 Dec 2026): R24 built, not online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R23 are online. R24, sharing the result of an event as a picture, is built and tested locally.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/SCREENS.md` page 14.

## State of R24
- App: `src/features/cubemeets/result-image/`, a share button in `live/live-cubemeet.tsx`. No database change.
- Two new packages, approved: `expo-media-library` and `expo-sharing`. `app.json` blocks the permissions to read photos.
- Seen on the web (320, 390, 1280 wide) and in Expo Go on the Android emulator: designs, sizes, saving, sharing, QR code.

## FIRST
`git status; git log --oneline -5`

## Going online (each with Renz's yes)
1. Done 31 Dec 2026: commit `5cc8f98` and push.
2. NO `eas update` for 1.1.0: the two packages are not in that app and it would not open.
3. APK 1.2.0 (build 7) is built; Renz saved and shared a picture with it. Next: the GitHub release, in the order of `CLAUDE.md` ("New APK"). Updating from 1.1.0 also tests Android's install window (R20).
4. Not tried: Android 12 or older (there it asks for permission).
5. Web deploy, together with `public/version.json`.
6. Still open from before: a real phone notification (`handoff-114.md` point 6), iOS.

## Working notes
- Expo Go lacks the new part of `expo-media-library`, so the code uses `expo-media-library/legacy`.
- `react-native-svg` on Android moves the wrong sign when two belong closer together: times get a place for every sign (`result-picture.tsx`).
- The QR code needs plain squares and 4 quiet modules, or phones miss it.
- Local tests need the local PUBLISHABLE key; `.env` points to HOSTED.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
