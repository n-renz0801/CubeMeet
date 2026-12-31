# CubeMeet handoff 114 (31 Dec 2026): R21 is built and tested locally, nothing is online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R20 are online, R21 (three phone notifications, Android) is built, R22 and R23 are approved.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. "Phone notifications (D19)" in `docs/ARCHITECTURE.md`

## State
- Database D19: `supabase/migrations/20261231140000_phone_notifications.sql`, 54 new tests (2150 pass). LOCAL only.
- Edge Function `supabase/functions/push`, not deployed. Tested through the whole chain with a stand-in for Expo: texts, retry after a 503, phones that are gone, 4 a day, wrong secret.
- App: `src/features/notifications/push.android.ts` (`push.ts` is the empty one for web and iOS), the row in Settings, two new kinds behind the bell.
- Emulator, Expo Go with a fake token and a local message: Android's question, on and off, blocked, back from Android's settings, a tap with the app open in the background and closed, logging out without a connection.
- Expo Go shows a warning bar about `expo-notifications` in development. Harmless; it covers the tabs until closed.

## FIRST
`git status; git log --oneline -5`. See whether R21 is committed.

## Next, each with Renz's yes, in this order
1. The commit and push. The privacy text is in (approved 31 Dec 2026); `LEGAL_VERSION` stays, so nobody has to accept again.
2. Hosted migration: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run`, then without `--dry-run`.
3. One new random secret: `PUSH_SECRET` for the function, `push_secret` in Vault. Renz sets both in the dashboard; never in the chat or the repo. `push_url` in Vault is `https://nkajmynmcusknfmgwlgj.supabase.co/functions/v1/push`. Leave `push_url` out until the last step: without it nothing is sent.
4. Deploy the function `push`.
5. Web deploy (privacy text, the new kinds behind the bell), then a small `eas update` to 1.1.0. This is also the open R20 test. APK 1.1.0 already has the notification part, so no new build is needed.
6. On a real phone: turn it on, let another account start a Cubemeet, end an event and make a public one; the tap; both channels in Android's settings; log out; switch account.
7. Still open from R20: Android's install window with a real newer APK, and the merge into `main`.
Then R22.

## Working notes
- The Firebase key on expo.dev is unproven until step 6. If nothing arrives, read the logs of the function: `push: not delivered <reason>`.
- One log line on the emulator, once, source not found: "Can't perform a React state update on a component that hasn't mounted yet".
- `.env` points to HOSTED: override the URL and key for local tests only.
- `uiautomator dump` hangs while a loading animation runs: use screenshots there, with `timeout`.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
