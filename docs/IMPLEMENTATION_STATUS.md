# Implementation status (ACTIVE, 30 Dec 2026)

Full history is in `docs/archive/` (do not upload or read it unless needed). Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (on hosted Supabase; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth, Profile, Edit profile, Settings, profile pictures, switch account.
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, page, organizers, ownership transfer, list (screens 01 to 17). Postponed: share, QR, cover image.
- Phases 6 and 7: registration, events, rounds, event registration.
- Phase 8: solves, results in SQL, corrections, solve timer, podium.
- Phase 9: qualification, advancement.
- Phase 11: scrambles (generate, paste, 2D pictures, redo); good on Android.
- Phase 12: records and statistics on profiles and community pages.
- Account deletion (database, `delete-account` Edge Function, screen); good on Android.
- Phase 13: feedback; good on Android.
- Create Cubemeet: events and rounds step (`20261223170000`, `20261223180000`).
- UX simplification (25 Dec 2026), "Mine" filter (`20261225100000`).
- "Scoreboard" redesign (26 Dec 2026), replaced step by step by "Arena".
- Tests: 1728 pgTAP tests passing (local, 28 Dec 2026); typecheck and lint clean (30 Dec).

## Current state (30 Dec 2026)
- DESIGN: the whole app is redrawn and final in Figma ("Arena", 224 screens). `docs/SCREENS.md` maps every screen to its rule and code. Rules not built yet are marked **NEW** in the decisions file.
- CODE: steps R1 (look), R2 (shared parts), R4 (the live page, `src/features/cubemeets/live/`, and entering times, `entry/`) and R5 (`meet-page`, `manage-screen`, `details-sheet`, Edit, Delete; People, Registration, Organizers, Hand over, Scrambles) are done. Pages behind Manage load through `page-load.ts`. Other screens keep the "Scoreboard" layout with the new parts.
- DATABASE: R3a and R3b built D1 to D8 and D13 (`20261228100000` to `20261228200000`), LOCAL only. D9 to D12 and D14 each need the owner's yes. Hosted is at `20261226120000`; pushing needs its own yes. Until then start, undo and marks on the live page work only against the local database.
- Git: branch `redesign/arena` (local, not pushed), made from `redesign/scoreboard`; `main` is at `cc954fa`. `a.out` stays untracked.
- NEXT: step R6 of `docs/ROADMAP.md` (making a Cubemeet), see `handoff-92.md`.

## Not verified (one list; do not repeat per session)
- Walked through on the web and in the Android emulator against the local database (25 Dec): creator, organizer, participant and signed out, from draft to deletion. Not tried: Skip or failure while generating scrambles, custom advancement, ties, failed loads of single cards.
- R1: the real app icon and splash on a device.
- R2: seen on Android and web, also 360 wide with 1.3x text. The old screens behind a login: main ones seen on the web only (28 Dec). Not seen: iPhone, reduced motion, a screen reader, Android's three-button bar.
- R3: tested in the database only: latecomers, scrambles for participants.
- R4a: seen on Android (also 360 wide, 1.3x text) and web, organizer and visitor. Not tried: pressing Keep on the changed-result card, two organizers starting at once, a lost connection while starting, iPhone, a screen reader. Not built: the soft fade at the right end of the events row (needs a package). On the web a new first scramble needs a spare.
- R4b: seen on Android (also 360 wide, 1.3x text, offline) and web, organizer and participant. Not tried: the timer on the web, iPhone, a screen reader, a real phone's vibration.
- R5a: seen on Android (also 360 wide, 1.3x text); on the web only looked at, phone and desktop width. Not tried: a pending hand-over in Manage, dropping an event while live, the link's copy button, failed loads, iPhone, a screen reader.
- R5b: seen on Android (also 360 wide, 1.3x text, keyboard open) and web, creator, participant and signed out. Not tried: accepting a hand-over, an organizer who is not the creator, swapping without a spare, making 6x6 and Clock scrambles on the new page, a failed save, iPhone, a screen reader.
- Leaving a form with unsaved changes: iOS swipe back (built, untested); the browser's own Back button skips the warning. `usePreventRemove` from `expo-router/react-navigation` is undocumented in SDK 57: recheck when upgrading.
- Account deletion in the app: switching to another saved account afterwards, and the owns-community and owns-Cubemeet messages.
- Feedback screen: failed send, upload retry and the daily limit.
- Scrambles: iOS (the bundled cubing.js there); web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- Never seen on screen: Switch account from Settings, a transfer accepted by the other person.
- iOS (everything), a real phone, how the timer vibrations feel (Android receives them), a second device for live updates, screen readers.
- Edge cases: very long names, large font scale, small screens, keyboard open, 100+ friends, more than 20 Cubemeets (Load more), a deadline passing, empty and failed frames, deleted accounts, non-English names with combining marks.

## Known issues
- Emulator-only: "Bluetooth keeps stopping", flickering wallpaper. `supabase_vector` restarts on Windows and `supabase gen types` prints an oxfmt hint (both harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself. After adding a route restart `npx expo start -c`.
- Hosted test accounts and legal drafts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
