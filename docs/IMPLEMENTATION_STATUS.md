# Implementation status (ACTIVE, condensed 23 Dec 2026, session 86)

Full history is in `docs/archive/` (do not upload or read it unless needed). Keep THIS file under about 6 KB: fold finished work into "Done" in one line, replace (never append) "Current state", and keep ONE consolidated "Not verified" list.

## Done (all on hosted Supabase; migrations are in `supabase/migrations`, files in `src/features/<area>`)
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, tabs, tokens, security baseline, local stack and pgTAP tests (`npx supabase test db`).
- Phase 2: auth, Profile, Edit profile, Settings, profile pictures, switch account.
- Phases 3 and 4: communities, invitations and ownership transfer, friends, search, notifications.
- Phase 5: Cubemeet create, edit, drafts, Start, Conclude, Delete, page, organizers, ownership transfer, list (screens 01 to 17). Postponed: share, QR, cover image.
- Phases 6 and 7: registration, events, rounds, event registration, End Event and reopen.
- Phase 8: solves, results in SQL, live Round screen, entry sheet, corrections, solve timer, podium.
- Phase 9: qualification and advancement; good on Android (owner).
- Phase 11: scrambles (generate, paste, 2D pictures, redo; cubing.js in a WebView); good on Android (owner).
- Phase 12: records and statistics on profiles and community pages; checks passed (owner).
- Account deletion (database, `delete-account` Edge Function, screen); good on Android (owner).
- Phase 13: feedback database and screen; good on Android (owner).
- Home tab removed (Cubemeets is `/`); unfinished features are in PRD section 21.
- The creator can delete a concluded Cubemeet by typing its name (`20261223160000`); good in the emulator (owner).
- Create Cubemeet events and rounds step, with advancement, spares and scramble generation at creation (`20261223170000`, `20261223180000`), and the Cubemeet page redesign.
- Tidied events and rounds and review steps; owner approved on the emulator.
- Tests: 1438 pgTAP tests passing; typecheck and lint clean (23 Dec 2026).

## Current state (session 86, 23 Dec 2026)
- Git: last feature commit `f43526d` "Tidy events and rounds and review steps", pushed, then handoff 83 (confirm with `git log`). Nothing uncommitted; `a.out` stays untracked.
- Hosted: up to date through `20261223180000` (dry run checked).
- NEXT: owner's choice. Unfinished features are in PRD section 21 (Future updates).

## Not verified (one list; do not repeat per session)
- Create Cubemeet: scramble generation at creation (including skip and failure), custom advancement and spares after creation, and resuming a draft with a plan were not reported.
- Cubemeet page redesign: which statuses and roles were seen was not reported.
- Profile and community records: which states were seen (real times, long names, empty, tie, failed load) was not reported.
- Account deletion in the app: switching to another saved account afterwards, and the owns-community and owns-Cubemeet messages.
- Feedback screen: failed send, upload retry and the daily limit.
- Scrambles: not every event tried; web has no Generate button or non-cube pictures; the shared sheet keyboard change was not checked on every sheet.
- Never seen on screen: registration settings (6c), remove a participant (6d), Cubemeet page Add round, Edit round save and remove round, the final N1 card redesign (pills, icons, skeleton).
- Android emulator only for almost everything: iOS and web (`boxShadow`, `borderCurve`, `Modal`, SVG cube, dialogs, timer vibration), a second device for live updates, a participant who is not an organizer, screen readers.
- Edge cases: very long names, large font scale, small screens, keyboard open, 100+ friends, more than 20 Cubemeets (Load more), a full registration, a deadline passing, empty and failed frames, deleted accounts, non-English names with combining marks.

## Known issues
- Emulator-only: "Bluetooth keeps stopping", flickering wallpaper. `supabase_vector` restarts on Windows and `supabase gen types` prints an oxfmt hint (both harmless).
- The free hosted Supabase project PAUSES after about a week idle: the app shows "Can't reach Cubemeet" at log-in; restore it in the dashboard.
- iOS 26+ draws the tab bar background itself. After adding a route restart `npx expo start -c`.
- Hosted test accounts and legal drafts: see "Before the app is shared" in the decisions file.

## Not started
Everything in PRD section 21 (Future updates), including exports, Help, accessibility and iOS and web testing.
