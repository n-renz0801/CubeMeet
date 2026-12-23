# Implementation status (ACTIVE, condensed 23 Dec 2026, session 83)

Full history is in `docs/archive/` (do not upload or read it unless needed). Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (all on hosted Supabase unless noted; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens and fonts, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth (sign-up, 6-digit email codes, log-in Edge Function, forgot password and username, legal drafts), Profile, Edit profile, Settings, profile pictures, switch account (Android and iOS). Account deletion is built (below).
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, Cubemeet page, organizers, ownership transfer, the single Cubemeets list with the N1 card and WCA event icons (screens 01 to 17). Postponed: share, QR, cover image (screens 21 to 24).
- Phase 6: registration (register, withdraw, Participants, registration settings, remove a participant).
- Phase 7: events, rounds, event registration (own events, organizers remove a person from an event), End Event and reopen.
- Phase 8: solves and round entries, results computed in SQL, Round screen with live updates, entry sheet, add and remove people, corrections and resets, solve timer with inspection, event podium.
- Phase 9: qualification and advancement (database, rule setting, live standing, review and confirm, `advanced_to_round` notification; migrations through `20261222090000`); owner reported it good on Android.
- Phase 11: scrambles (database, Scrambles sheet with Generate, move pad and paste, 2D pictures, entry sheet and timer display, redo; cubing.js in `react-native-webview`; migrations through `20261222110000`); owner reported it good on Android.
- Phase 12 slices 12a and 12b: records and statistics functions (`20261223090000_records.sql`) and the Statistics, Personal records and Community records sections on own and other profiles (`src/features/records`); emulator checks passed (owner).
- Phase 12 slice 12c: Community records section on the community page (`community-records.tsx`); owner reported it good.
- Account deletion: database (`20261223120000`), `delete-account` Edge Function (hosted script `scripts/test-delete-account.ps1` passed 4/4), `/delete-account` screen and redesigned Settings (`gradient-screen.tsx`); owner reported it good on Android.
- Phase 13 feedback database (`20261223150000_feedback.sql`, private `feedback` bucket, types regenerated); `delete-account` redeployed and rechecked.
- Phase 13 feedback screen (`/feedback`, `src/features/feedback`, Support section in Settings); owner reported it good on Android.
- Home tab removed (Cubemeets is `/`); PRD now lists unfinished features in section 21.
- The creator can delete a concluded Cubemeet by typing its name (`20261223160000`, hosted); owner reported it good in the emulator.
- Tests: 1417 pgTAP tests passing (23 Dec 2026).

## Current state (session 85, 23 Dec 2026)
- Git: last feature commit "Docs: PRD future updates", then handoff 82 (confirm with `git log`). `a.out` stays untracked.
- Hosted: up to date through `20261223150000`; `delete-account` deployed with screenshot removal.
- UNCOMMITTED on purpose (owner): a Cubemeet page redesign in `cubemeet-screen.tsx`, `events-card.tsx`, `my-events.tsx`, `registration-card.tsx`, plus the untracked `upcoming-signup.tsx`. Never stage, replace or discard without asking.
- NEXT: owner's choice. Unfinished features are in PRD section 21 (Future updates).

## Not verified (one list; do not repeat per session)
- Profile records: which states were seen (real times, long names, failed load) was not reported.
- Account deletion in the app: switching to another saved account afterwards, and the owns-community and owns-Cubemeet messages, were not reported.
- Community records on the community page: which states were seen (records, empty, failed load, tie) was not reported.
- Feedback screen: failed send, upload retry and the daily limit were not reported.
- Scrambles: Android emulator only; not every event tried; web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- Never seen on screen: registration settings (6c), remove a participant (6d), Add round, Edit round save, remove round, the final N1 card redesign (pills, icons, skeleton).
- Android emulator only for almost everything: iOS and web (`boxShadow`, `borderCurve`, `Modal`, SVG cube, dialogs, timer vibration), a second device for live updates, a participant who is not an organizer, screen readers (the timer's hold to start).
- Edge cases: very long names, large font scale, small screens, keyboard open, 100+ friends, more than 20 Cubemeets (Load more), a full registration, a deadline passing, empty and failed frames, deleted accounts (shown as "Deleted User" or "Someone"), non-English names with combining marks.

## Known issues
- Emulator-only: "Bluetooth keeps stopping", flickering wallpaper. `supabase_vector` restarts on Windows and `supabase gen types` prints an oxfmt hint (both harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself. After adding a route restart `npx expo start -c`.
- Hosted test accounts and legal drafts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
