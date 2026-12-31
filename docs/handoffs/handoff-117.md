# CubeMeet handoff 117 (31 Dec 2026): R24 online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R24 are online; R24 (sharing the result of an event as a picture) was the last approved step.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/SCREENS.md` page 14.

## State of R24
- App: `src/features/cubemeets/result-image/`, a share button in `live/live-cubemeet.tsx`. No database change.
- Two new packages, approved: `expo-media-library` and `expo-sharing`. `app.json` blocks the permissions to read photos.
- Seen on the web (320, 390, 1280 wide) and in Expo Go on the Android emulator: designs, sizes, saving, sharing, QR code.

## FIRST
`git status; git log --oneline -5`

## Done on 31 Dec 2026
Branch pushed, APK 1.2.0 (build 7), GitHub release `v1.2.0` (same signing key as 1.1.0), web deployment `k7mgbkz0l0`. Renz saved and shared a picture in the APK. The main address kept the old version again: `npx eas-cli@latest deploy:alias --prod --id <deployment>` moved it.

## What is left (each with Renz's yes)
1. Merge `redesign/arena` into `main` (R24 is not there yet).
2. Update a phone from 1.1.0 inside the app: Android's install window (R20).
3. R24 on Android 12 or older (there it asks for permission).
4. A real phone notification (`handoff-114.md` point 6), iOS.
5. NEVER `eas update` this code for 1.1.0: the two packages are not in that app and it would not open.

## Working notes
- Expo Go lacks the new part of `expo-media-library`, so the code uses `expo-media-library/legacy`.
- `react-native-svg` on Android moves the wrong sign when two belong closer together: times get a place for every sign (`result-picture.tsx`).
- The QR code needs plain squares and 4 quiet modules, or phones miss it.
- "127.0.0.1" and "sb_secret_" stand once each in every web build, inside the Supabase library. Look for the local address with its port instead.
- Local tests need the local PUBLISHABLE key; `.env` points to HOSTED.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
