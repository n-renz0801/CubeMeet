# CubeMeet handoff 114 (31 Dec 2026): R21 is online, the test on a phone is postponed

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R20 are online, R21 (three phone notifications, Android) is built, R22 and R23 are approved.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. "Phone notifications (D19)" in `docs/ARCHITECTURE.md`

## State
- Database D19: `supabase/migrations/20261231140000_phone_notifications.sql`, 54 new tests (2150 pass). On hosted since 31 Dec 2026.
- Edge Function `supabase/functions/push`, deployed. Tested through the whole chain with a stand-in for Expo: texts, retry after a 503, phones that are gone, 4 a day, wrong secret.
- App: `src/features/notifications/push.android.ts` (`push.ts` is the empty one for web and iOS), the row in Settings, two new kinds behind the bell.
- Emulator, Expo Go with a fake token and a local message: Android's question, on and off, blocked, back from Android's settings, a tap with the app open in the background and closed, logging out without a connection.
- Expo Go shows a warning bar about `expo-notifications` in development. Harmless; it covers the tabs until closed.

## FIRST
`git status; git log --oneline -5`. R21 is commit `1cd7c3f`, pushed.

## Next, each with Renz's yes, in this order
1. Done: commit and push, with the approved privacy text (`LEGAL_VERSION` stays, nobody has to accept again).
2. Done: hosted migration D19, checked (no rights for the app, old Cubemeets marked as announced).
3. Done by Renz: the same random secret as `PUSH_SECRET` (function) and `push_secret` (Vault). That the two match is unproven until the first call: a 401 in `net._http_response` means they differ. `push_url` was added on 31 Dec 2026, so messages are ON. To stop them, delete that one Vault entry (value: `https://nkajmynmcusknfmgwlgj.supabase.co/functions/v1/push`).
4. Done: function `push` deployed 31 Dec 2026; it refuses every call until `PUSH_SECRET` is set.
5. Web: done 31 Dec 2026 (privacy text, the new kinds behind the bell). Small update sent to 1.1.0 the same day (group `f5f83add`, Android only, commit `1cd7c3f`); it arrived on the phone of Renz, so small updates work (R20 test passed). APK 1.1.0 already has the notification part, so no new build is needed.
6. POSTPONED by Renz (31 Dec 2026): no real message has been seen yet. Their phone is registered. On a real phone, let another account start a Cubemeet, end an event and make a public one; the tap; both channels in Android's settings; log out; switch account.
7. Still open from R20: Android's install window with a real newer APK, and the merge into `main`.
Then R22.

## Working notes
- The Firebase key on expo.dev is unproven until step 6. If nothing arrives, read the logs of the function: `push: not delivered <reason>`.
- One log line on the emulator, once, source not found: "Can't perform a React state update on a component that hasn't mounted yet".
- `.env` points to HOSTED: override the URL and key for local tests only.
- `uiautomator dump` hangs while a loading animation runs: use screenshots there, with `timeout`.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
