# Implementation status (ACTIVE, 31 Dec 2026)

Full history is in `docs/archive/`. Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (on hosted Supabase; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth, Profile, Settings, profile pictures, switch account.
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, page, organizers, ownership transfer, list, events and rounds step, "Mine". Postponed: cover image.
- Phases 6 and 7: registration, events, rounds, event registration.
- Phase 8: solves, results in SQL, corrections, solve timer, podium.
- Phase 9: qualification, advancement.
- Phase 11: scrambles (generate, paste, 2D pictures, redo); good on Android.
- Phase 12: records and statistics on profiles and community pages.
- Account deletion (`delete-account` Edge Function).
- Phase 13: feedback.
- Tests: 2096 pgTAP tests passing (local), typecheck clean (31 Dec 2026).

## Current state (31 Dec 2026)
- DESIGN: the whole app is redrawn and final in Figma ("Arena", 224 screens). `docs/SCREENS.md` maps every screen to its rule and code. Rules not built yet are marked **NEW** in the decisions file.
- CODE: R1 to R12 are done (R12 except iOS), R14 (times in order), R15 (Competitive and Casual), R16 (private) and R17 (links, QR code, sharing). Every screen is rebuilt.
- MOTION AND HAPTICS (30 Dec 2026): one set of short motions and taps through the shared parts, rules in `docs/SCREENS.md` page 10.
- DATABASE: R3a and R3b built D1 to D8 and D13 (`20261228100000` to `20261228200000`), R7a built D9 and D12 (`20261230100000` to `20261230120000`), R7b D10 (`20261230130000` to `20261230160000`), R9c D14 (`20261230170000`), R10 D11 (`20261230180000`), R14 D15 (`20261231100000`), R15 D16 (`20261231110000`), all on local and hosted. R16 D17 (`20261231120000`) and R17 D18 (`20261231130000`): LOCAL only, the app code needs both on hosted.
- Git: branch `redesign/arena` (on GitHub up to R12 and the fixes after it); merged into `main` on 30 Dec 2026. `a.out` stays untracked.
- Renz tested the app on their phone in Expo Go (30 Dec 2026).
- NEXT: R18, the web version online (`handoff-110.md`). Until then shared links lead nowhere.

## Not verified (one list; do not repeat per session)
- Motion: how the taps feel and how smooth it is on a real phone (also R8b), everything on iOS, and going back in a real Android build (in Expo Go the page you leave is empty while it slides away).
- R12: seen on the web (320 and 360 wide, reduced motion, names on buttons) and the Android emulator (360 wide; main pages at 1.3x and 2x text). Not tried: TalkBack or VoiceOver themselves.
- R14: seen on the web (320, 360) only; not on Android, nor a round without scrambles.
- R15, R16: seen on the web (320, 360, 390); on Android only a few pages, not in large text.
- R17: seen on the web and the Android emulator (320 and 411 wide). Not tried: scanning with a real phone, a link opening the installed app, large text, a failed load or failed new link.
- R3: ties, failed loads of single cards, latecomers, scrambles for participants.
- R1: the real app icon and splash on a device; also that the logo Home opens out of stands exactly on the splash logo (Expo Go shows its own splash).
- R8a: switching to a saved account from 1.11 (also its badge turn), no connection.
- R9, not tried: Load more in a community's Cubemeets, an answer failing on the page, pull to refresh, accepting a hand-over asked from the new page, a failed delete.
- R10, not tried: cropping a photo on Android (its picker opens), a failed save, a very long results list.
- R11, not tried: a screenshot in feedback, "Accounts on this phone" on the visitor's Profile, an answer failing.
- R2: Android's three-button bar.
- R4a, not tried: pressing Keep on the changed-result card, two organizers starting at once, a lost connection while starting. Not built: the soft fade at the right end of the events row (needs a package).
- R4b: the timer on the web.
- R5a, not tried: a pending hand-over in Manage, dropping an event while live, failed loads.
- R5b, not tried: accepting a hand-over, swapping without a spare, making 6x6 and Clock scrambles on the new page, a failed save.
- R6, not tried: scrambles failing, no connection while saving, a saved online place.
- R7a, not tried: Load more, a lost connection while joining.
- R7b-1, not tried: a crown or PR mark on Home, new times arriving by themselves there.
- R7b-2, not tried: a friend request failing, a shared place on the podium card, how smoothly the cube turns on a real phone.
- Leaving a form with unsaved changes: iOS swipe back (built, untested); the browser's own Back button skips the warning. `usePreventRemove` from `expo-router/react-navigation` is undocumented in SDK 57: recheck when upgrading.
- Account deletion: switching to another saved account afterwards.
- Feedback: failed send, upload retry, daily limit.
- Scrambles: iOS (the bundled cubing.js there); web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- iOS (everything, also swipe back and its keyboard), a second device for live updates, screen readers.
- Edge cases: 100+ friends, more than 20 Cubemeets (Load more), a deadline passing, empty and failed frames, deleted accounts, non-English names with combining marks.

## Known issues
- `supabase_vector` restarts on Windows (harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself.
- Hosted test accounts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
