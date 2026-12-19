# Implementation status (ACTIVE, condensed 19 Dec 2026, session 61)

Full per-handoff history (about 98 KB) is in `docs/archive/IMPLEMENTATION_STATUS-full-to-session52.md`: do not upload or read it unless needed. Keep THIS file under about 6 KB: when something is finished, fold it into "Done" in one line and delete its "state" text.

## Done
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, CLI linked to hosted (Singapore), ESLint and Prettier, docs set, `src/` structure, four native tabs, Sticker fonts and tokens, baseline security migration and guard test, generated types, local stack (`npx supabase test db`).
- Phase 2 (auth and profile): hosted setup, secure session storage, log-in, help screen, sign-up, email confirmation by 6-digit code, forgot password and username, Terms and Privacy drafts, Gmail SMTP, `account-email` and `login` Edge Functions, Profile tab, Edit profile, Settings, profile picture upload. Account deletion is DESIGNED only.
- Phase 3 (communities), Phase 4 (friends, search, notifications), slice 3e (invitations and ownership transfer): built, Android verified.
- Phase 5 design-and-shell: screens 01 to 10 built as shells (session 54 finished screen 10).
- Phase 5 slice 1 DATABASE (sessions 55 to 57): `cubemeets` table (one table, `status` column), save and delete functions, pgTAP tests, types regenerated, rules in decisions section 9. Connected: create flow (02 to 05), Community sheet (owner's communities only), Created (06), Cubemeet page (10, read side), Cubemeets tab (01) and Your drafts (07) with real delete (08), through `cubemeets-api.ts` and `cubemeets-list.ts`.
- Resume Draft and screen 09 for real (session 57): the create route takes `?id=`, opens the draft at `draft_step` and saves under the same id; the Leave dialog opens only when the form differs from the saved copy; "Draft not found" for a missing draft or one that is not the person's. Android checks passed.
- Screen 12, Edit Cubemeet, for real (session 59): `update_cubemeet` (migration `20261219120000`, on hosted), `updateCubemeet`, and the edit mode of the create flow (form only, Save changes, Discard changes dialog, the Cubemeet page reloads on focus). Android checks passed.
- Screen 13, Start, Conclude and Delete (session 60): dialog `manage-cubemeet-dialog.tsx`, migration `20261219140000` (`start_cubemeet`, `conclude_cubemeet`, `delete_cubemeet`, on hosted). Delete removes only the `cubemeets` row for now. Android checks passed.
- Screen 14, Concluded Cubemeet page (session 61): the screen 10 page with status Concluded and its own look (navy header, laurel wreath `cubemeet-wreath.tsx`, a quiet note). No route, no migration. Android checks passed.
- Screen 15, Organizers (sessions 61 to 63): route `/cubemeet-organizers?id=` (`organizers-screen.tsx`, `add-organizer-sheet.tsx`, `remove-organizer-dialog.tsx`, `organizer-parts.tsx`, `organizers-api.ts`), migration `20261219160000` (table `cubemeet_organizers`, `appoint_organizer`, `remove_organizer`, organizers may edit and start, notification type `organizer_appointed`; on hosted). Client: the notification row, the Cubemeet page lists all organizers (Edit and Start for any organizer, Conclude and Delete creator only), the edit route accepts organizers (Community row locked for them), the Cubemeets tab lists Cubemeets where the person is an organizer (Organizer chip). Android checks passed with two accounts.
- Screen 16, Transfer ownership, SHELL only (sessions 63 and 64): `ownership-section.tsx` on the Organizers screen, route `/cubemeet-transfer` (`transfer-picker-screen.tsx`, `transfer-confirm-dialog.tsx`, `withdraw-offer-dialog.tsx`), fake offer store `transfer-shell.ts` (delete it at the database step). No database yet. Android emulator checks passed. All wording and rules are unconfirmed (decisions section 9).
- Expo Go on the owner's phone works when phone and laptop share the same Wi-Fi.

## Current state (session 64, 19 Dec 2026)
- Git: check `git status` and `git log --oneline -5` first. Screens 01 to 15 and the screen 16 shell are committed (the screen 16 commit is the newest code commit). Handoff 60 is the newest handoff but is STALE for screen 15: trust this file. Only the untracked `a.out` stays out (never commit it).
- Hosted database: local and remote migration lists match (checked session 62, last migration `20261219160000`).
- Slice 1 and screens 11 to 15 are finished. On the Cubemeet page the creator of an Upcoming or Ongoing Cubemeet has Edit, Start (or Conclude) and Delete; any organizer has Edit and Start.
- Next: the screen 16 DATABASE step (a table for ownership offers, accept and decline, withdraw, the notification, `creator_id` change). First ask the owner the open points in decisions section 9 one at a time, then migration, pgTAP, types, client, and delete `transfer-shell.ts`. After that ask which screen is next and for its picture (ONE picture only).
- Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on tab draft cards; default cover image (placeholder cube now); retrofitting older screens (only on request); a "see more" for long descriptions on screen 10; card dates adding the year when it is not the current year (my choice, unconfirmed); the body lines of the screen 13 dialogs (my choice, unconfirmed); all screen 16 wording and rules (unconfirmed); the delete-community dialog must say that its Cubemeets are deleted (owner choice, my proposal unconfirmed).
- Later slices must extend `delete_cubemeet` (events, rounds, registrations, solves, link and QR code, participant notifications, organizer and offer rows) and add the Concluded page rules. Ownership transfer must keep the old creator as an organizer. Account deletion removes organizer roles in unconcluded Cubemeets (decisions section 5).

## Not verified (consolidated; do not repeat per session)
- Screen 15 and the Cubemeet page with a very long name, the Concluded note on screen 15, the empty and error frames of screen 15 and the notification row (the organizer and visitor views, the notification, Edit, Start and the tab chip were checked with two accounts in session 63). iOS and web for almost everything in Phase 5 (`boxShadow`, `borderCurve`, `Modal`, the SVG cube, the screen 13 dialogs); only the Android emulator and the owner's Android phone were checked. iOS swipe-back may skip the screen 09 dialog. Edit mode was not tried with a community the person no longer owns (the sheet may not show it selected), nor with an Ongoing Cubemeet whose dates are already in the past.
- Edge cases not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers, 100+ friends, 100 pending invitations, deleted-account senders showing "Someone", lists of many Cubemeets (no paging yet), card dates across years, a resumed draft whose saved step is 1 or 2.
- Not tested on hosted: names with combining marks (Thai, Devanagari), non-English community names.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and flickering wallpaper. `supabase_vector` restarts on Windows (harmless). `supabase gen types` prints an oxfmt hint (ignore).
- The free hosted Supabase project PAUSES after about a week of no activity: the app then shows "Can't reach Cubemeet" at log-in. Restore it in the dashboard (it was paused on 19 Dec 2026).
- iOS 26+ draws the tab bar background itself (`NativeTabs` `backgroundColor` has no effect there).
- Typed routes: restart `npx expo start -c` after adding a route.
- Hosted test accounts and legal drafts: see "Before the app is shared" in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

## Not started
Phase 5 screens after screen 16 (see `docs/design/README-design-brief-p5.md`) and Phases 6 to 13, see `docs/ROADMAP.md`. Events and Rounds screens wait for Phase 7.
