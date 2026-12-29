# Implementation status (ACTIVE, 30 Dec 2026)

Full history is in `docs/archive/` (do not upload or read it unless needed). Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (on hosted Supabase; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth, Profile, Edit profile, Settings, profile pictures, switch account.
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, page, organizers, ownership transfer, list (screens 01 to 17). Postponed: share, QR, cover image.
- Phases 6 and 7: registration, events, rounds, event registration, End Event and reopen.
- Phase 8: solves, results in SQL, live Round screen, entry sheet, corrections, solve timer, podium.
- Phase 9: qualification and advancement; good on Android (owner).
- Phase 11: scrambles (generate, paste, 2D pictures, redo); good on Android (owner). cubing.js is inside the app; checked on the emulator with the network off.
- Phase 12: records and statistics on profiles and community pages; checks passed (owner).
- Account deletion (database, `delete-account` Edge Function, screen); good on Android (owner).
- Phase 13: feedback database and screen; good on Android (owner).
- Create Cubemeet events and rounds step, with advancement, spares and scramble generation at creation (`20261223170000`, `20261223180000`), and the Cubemeet page redesign.
- UX simplification (25 Dec 2026): one main action per screen, shorter creation; "Mine" filter and a Cubemeets list on community pages (`20261225100000`).
- "Scoreboard" redesign (owner approved 26 Dec 2026): shared parts, pull to refresh, questions before removals, 1234 types 12.34, Upcoming rounds locked. Its look is now replaced by "Arena".
- Tests: 1728 pgTAP tests passing (local); typecheck and lint clean (28 Dec 2026).

## Current state (30 Dec 2026)
- DESIGN: the whole app is redrawn and final in Figma ("Arena", 224 screens). `docs/SCREENS.md` maps every screen to its rule and code. The PRD and the decisions file follow the new design; rules not built yet are marked **NEW** there.
- CODE: steps R1 (look), R2 (shared parts) and R4a (the live page, `src/features/cubemeets/live/`) are done. Its Details and Manage pages are interim, with today's cards and words ("Conclude"), until R5a, like `/cubemeet-round` and `/cubemeet-events`. Other screens keep the "Scoreboard" layout with the new parts.
- DATABASE: R3a and R3b built D1 to D8 and D13 (`20261228100000` to `20261228200000`), LOCAL only. D9 to D12 and D14 each need the owner's yes. Hosted is at `20261226120000`; pushing needs its own yes. Until then start, undo and marks on the live page work only against the local database.
- Git: branch `redesign/arena` (local, not pushed), made from `redesign/scoreboard`; `main` is at `cc954fa`. `a.out` stays untracked.
- NEXT: step R4b of `docs/ROADMAP.md` (entering times), see `handoff-89.md`.

## Not verified (one list; do not repeat per session)
- Walked through on the web and in the Android emulator against the local database (25 Dec): creator, organizer, participant and signed out, from draft to deletion. Not tried there: Skip or failure while generating scrambles, custom advancement, tied results, failed loads of single cards.
- R1: the real app icon and splash on a device (Expo Go shows neither; the pictures were checked).
- R2: seen on Android and web, also 360 wide with 1.3x text. The old screens behind a login: main ones seen on the web only (28 Dec). Not seen: iPhone, reduced motion, a screen reader, Android's three-button bar.
- R3: tested in the database only: latecomers, scrambles for participants.
- R4a: seen on Android (also 360 wide, 1.3x text) and web, organizer and visitor. Not tried: pressing Keep on the changed-result card, two organizers starting at once, a lost connection while starting, iPhone, a screen reader. Not built: the soft fade at the right end of the events row (needs a package). On the web a new first scramble needs a spare.
- Leaving a form with unsaved changes: iOS swipe back (built, untested); the browser's own Back button skips the warning. It uses `usePreventRemove` from `expo-router/react-navigation`, not documented for SDK 57: recheck when upgrading Expo.
- Account deletion in the app: switching to another saved account afterwards, and the owns-community and owns-Cubemeet messages.
- Feedback screen: failed send, upload retry and the daily limit.
- Scrambles: iOS (the bundled cubing.js there); web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- Never seen on screen: remove a participant from the whole Cubemeet (6d), a registration deadline, Edit round save, Switch account from Settings, a transfer accepted by the other person.
- iOS (everything), a real phone, how the timer vibrations feel (Android receives them), a second device for live updates, screen readers.
- Edge cases: very long names, large font scale, small screens, keyboard open, 100+ friends, more than 20 Cubemeets (Load more), a deadline passing, empty and failed frames, deleted accounts, non-English names with combining marks.

## Known issues
- Emulator-only: "Bluetooth keeps stopping", flickering wallpaper. `supabase_vector` restarts on Windows and `supabase gen types` prints an oxfmt hint (both harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself. After adding a route restart `npx expo start -c`.
- Hosted test accounts and legal drafts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
