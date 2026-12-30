# Implementation status (ACTIVE, 30 Dec 2026)

Full history is in `docs/archive/` (do not upload or read it unless needed). Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (on hosted Supabase; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth, Profile, Edit profile, Settings, profile pictures, switch account.
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, page, organizers, ownership transfer, list, events and rounds step, "Mine". Postponed: share, QR, cover image.
- Phases 6 and 7: registration, events, rounds, event registration.
- Phase 8: solves, results in SQL, corrections, solve timer, podium.
- Phase 9: qualification, advancement.
- Phase 11: scrambles (generate, paste, 2D pictures, redo); good on Android.
- Phase 12: records and statistics on profiles and community pages.
- Account deletion (`delete-account` Edge Function); good on Android.
- Phase 13: feedback; good on Android.
- Tests: 1839 pgTAP tests passing (local), typecheck and lint clean (30 Dec 2026).

## Current state (30 Dec 2026)
- DESIGN: the whole app is redrawn and final in Figma ("Arena", 224 screens). `docs/SCREENS.md` maps every screen to its rule and code. Rules not built yet are marked **NEW** in the decisions file.
- CODE: done are R1 (look), R2 (shared parts), R4 (live page, entering times), R5 (the Cubemeet page, Manage and its pages), R6 (making a Cubemeet), R7a (list, search, drafts, visitor pages) and R7b-1 (four tabs in the floating pill, the list on `/cubemeets`, Home in `src/features/home`). Other screens keep the "Scoreboard" layout.
- DATABASE: R3a and R3b built D1 to D8 and D13 (`20261228100000` to `20261228200000`), R7a built D9 and D12 (`20261230100000` to `20261230120000`), R7b-1 the first part of D10 (`20261230130000` to `20261230150000`), all LOCAL only. The rest of D10 (Lately), D11 and D14 each need the owner's yes. Hosted is at `20261226120000`; pushing needs its own yes. Until then the visitor list, the plus in the list, and start, undo and marks on the live page work only against the local database.
- Git: branch `redesign/arena` (local, not pushed), made from `redesign/scoreboard`; `main` is at `cc954fa`. `a.out` stays untracked.
- NEXT: step R7b-2 of `docs/ROADMAP.md`, see `handoff-96.md`.

## Not verified (one list; do not repeat per session)
- Older parts and R3: ties, failed loads of single cards, latecomers, scrambles for participants.
- R1: the real app icon and splash on a device.
- R2: seen on Android and web, also 360 wide with 1.3x text. Not seen: iPhone, reduced motion, a screen reader, Android's three-button bar.
- R4a: seen on Android (also 360 wide, 1.3x text) and web, organizer and visitor. Not tried: pressing Keep on the changed-result card, two organizers starting at once, a lost connection while starting, iPhone, a screen reader. Not built: the soft fade at the right end of the events row (needs a package).
- R4b: seen on Android (also 360 wide, 1.3x text, offline) and web, organizer and participant. Not tried: the timer on the web, iPhone, a screen reader, a real phone's vibration.
- R5a: seen on Android (also 360 wide, 1.3x text); on the web only looked at, phone and desktop width. Not tried: a pending hand-over in Manage, dropping an event while live, the link's copy button, failed loads, iPhone, a screen reader.
- R5b: seen on Android (also 360 wide, 1.3x text, keyboard open) and web, creator, participant and signed out. Not tried: accepting a hand-over, swapping without a spare, making 6x6 and Clock scrambles on the new page, a failed save, iPhone, a screen reader.
- R6: seen on Android (also 360 wide, 1.3x text, keyboard open) and web, creator and organizer. Not tried: scrambles failing, no connection while saving, a saved online place, iPhone, a screen reader.
- R7a: seen on Android (also 360 wide, 1.3x text, keyboard open) and web (phone and desktop width), with and without an account. Not tried: Load more, a lost connection while joining, iPhone, a screen reader.
- R7b-1: seen on Android (also 360 wide, 1.3x text, offline) and web, with and without an account, photos on the cube. Not tried: a crown or PR mark on Home, new times arriving by themselves there, reduced motion, iPhone, a screen reader.
- Leaving a form with unsaved changes: iOS swipe back (built, untested); the browser's own Back button skips the warning. `usePreventRemove` from `expo-router/react-navigation` is undocumented in SDK 57: recheck when upgrading.
- Switch account from Settings. Account deletion: switching to another saved account afterwards, and the owns-community and owns-Cubemeet messages.
- Feedback: failed send, upload retry, daily limit.
- Scrambles: iOS (the bundled cubing.js there); web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- iOS (everything), a real phone, how the timer vibrations feel (Android receives them), a second device for live updates, screen readers.
- Edge cases: 100+ friends, more than 20 Cubemeets (Load more), a deadline passing, empty and failed frames, deleted accounts, non-English names with combining marks.

## Known issues
- Emulator-only: "Bluetooth keeps stopping", flickering wallpaper. `supabase_vector` restarts on Windows and `supabase gen types` prints an oxfmt hint (both harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself. After adding a route restart `npx expo start -c`.
- Hosted test accounts and legal drafts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
