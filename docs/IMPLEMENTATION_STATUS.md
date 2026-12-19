# Implementation status (ACTIVE, condensed 19 Dec 2026, session 65)

Older full histories are in `docs/archive/IMPLEMENTATION_STATUS-superseded-session64.md` (do not upload or read it unless needed). Keep THIS file under about 6 KB: when something is finished, fold it into "Done" in one line and delete its "state" text.

## Done
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, CLI linked to hosted (Singapore), ESLint and Prettier, docs set, `src/` structure, four native tabs, Sticker fonts and tokens, baseline security migration and guard test, generated types, local stack (`npx supabase test db`).
- Phase 2 (auth and profile): hosted setup, secure session storage, log-in, help screen, sign-up, email confirmation by 6-digit code, forgot password and username, Terms and Privacy drafts, Gmail SMTP, `account-email` and `login` Edge Functions, Profile tab, Edit profile, Settings, profile picture upload. Account deletion is DESIGNED only.
- Phase 3 (communities), Phase 4 (friends, search, notifications), slice 3e (invitations and ownership transfer): built, Android verified.
- Phase 5 screens 01 to 10 built as shells (session 54), then connected in slice 1 (sessions 55 to 57): `cubemeets` table (one table, `status` column), save and delete functions, create flow, Community sheet, Created, Cubemeet page, Cubemeets tab, Your drafts, real delete. Rules in decisions section 9.
- Screens 11 to 14: Resume Draft and screen 09 (`?id=`), Edit Cubemeet (screen 12, `update_cubemeet`, migration `20261219120000`), Start, Conclude and Delete (screen 13, migration `20261219140000`; Delete removes only the `cubemeets` row for now), Concluded Cubemeet page (screen 14, no migration). Android checked.
- Screen 15, Organizers: route `/cubemeet-organizers?id=`, table `cubemeet_organizers`, `appoint_organizer`, `remove_organizer`, migration `20261219160000`; organizers may edit and start; notification `organizer_appointed`; Organizer chip on the Cubemeets tab. Android checked with two accounts.
- Screen 16, Transfer ownership (sessions 63 to 65): migration `20261219180000` (table `cubemeet_ownership_offers`, `offer_cubemeet_ownership`, `respond_to_cubemeet_offer`, `withdraw_cubemeet_offer`, a trigger that cancels a pending offer on conclude, three notification types; 66 pgTAP tests; on hosted, types regenerated). Client: `ownership-offers-api.ts`, `ownership-section.tsx`, `transfer-picker-screen.tsx` (route `/cubemeet-transfer?id=`), the two dialogs, and the notification files (Accept and Decline, status chip, accepted and declined rows). `transfer-shell.ts` is deleted. Wording approved short (decisions section 9). Android emulator checks passed with two accounts (offer, decline, withdraw, accept).
- Expo Go on the owner's phone works when phone and laptop share the same Wi-Fi.

## Current state (session 65, 19 Dec 2026)
- Git: check `git status` and `git log --oneline -5` first. The newest commits are the handoff docs, the notification commit and `5e6fcdf` (screen 16 client); check that `git push` was run (the owner pushes as its own command). Only the untracked `a.out` stays out (never commit it).
- Hosted database: local and remote migration lists match (checked session 65, last migration `20261219180000`).
- Slice 1 and screens 11 to 16 are finished. On the Cubemeet page the creator of an Upcoming or Ongoing Cubemeet has Edit, Start (or Conclude), Delete, Organizers and Transfer ownership; any organizer has Edit and Start.
- Next: ask which screen is next and for its picture (ONE picture only; the list is in `docs/design/README-design-brief-p5.md`). If he has none, offer a brief for another AI (frames, content, style rules, NO layout; written decisions win).
- Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on tab draft cards; default cover image (placeholder cube now); retrofitting older screens (only on request); a "see more" for long descriptions on screen 10; card dates adding the year when it is not the current year (my choice, unconfirmed); the body lines of the screen 13 dialogs and the failed texts and icons of the screen 16 dialogs (my choice, unconfirmed); the delete-community dialog must say that its Cubemeets are deleted (my proposal unconfirmed); a Cubemeet linked to a community keeps the link after an ownership transfer even if the new creator does not own that community.
- Later slices must extend `delete_cubemeet` (events, rounds, registrations, solves, link and QR code, participant notifications) and add the Concluded page rules. Account deletion (decisions section 5) removes organizer roles in unconcluded Cubemeets and must cancel pending ownership offers from or to the person (status `cancelled`, delete the recipient's notification); a creator who deletes the account has the pending offer cancelled first, then the normal creator rules apply. Activity History (PRD 5.4) will read the offer rows with their status.

## Not verified (consolidated; do not repeat per session)
- Screen 16: iOS and web; a picker with 100+ friends; very long names; the empty and error frames; an offer whose recipient later deletes the account (shows "Deleted User" on the creator side, "Someone" on the notification).
- Screen 15 and the Cubemeet page with a very long name, the Concluded note on screen 15, the empty and error frames of screen 15 and the notification row. iOS and web for almost everything in Phase 5 (`boxShadow`, `borderCurve`, `Modal`, the SVG cube, the screen 13 dialogs); only the Android emulator and the owner's Android phone were checked. iOS swipe-back may skip the screen 09 dialog. Edit mode was not tried with a community the person no longer owns, nor with an Ongoing Cubemeet whose dates are already in the past.
- Edge cases not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers, 100+ friends, 100 pending invitations, deleted-account senders showing "Someone", lists of many Cubemeets (no paging yet), card dates across years, a resumed draft whose saved step is 1 or 2.
- Not tested on hosted: names with combining marks (Thai, Devanagari), non-English community names.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and flickering wallpaper. `supabase_vector` restarts on Windows (harmless). `supabase gen types` prints an oxfmt hint (ignore).
- The free hosted Supabase project PAUSES after about a week of no activity: the app then shows "Can't reach Cubemeet" at log-in. Restore it in the dashboard.
- iOS 26+ draws the tab bar background itself (`NativeTabs` `backgroundColor` has no effect there).
- Typed routes: restart `npx expo start -c` after adding a route.
- Hosted test accounts and legal drafts: see "Before the app is shared" in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

## Not started
Phase 5 screens after screen 16 (see `docs/design/README-design-brief-p5.md`) and Phases 6 to 13, see `docs/ROADMAP.md`. Events and Rounds screens wait for Phase 7.
