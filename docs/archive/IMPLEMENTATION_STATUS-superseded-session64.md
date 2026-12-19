Old text replaced in session 64 (from docs\IMPLEMENTATION_STATUS.md). Kept for history only.

- Resume Draft and screen 09 for real (session 57): the create route takes `?id=`, loads the draft with `fetchCubemeet`, opens at `draft_step`, saves under the same id; the Leave dialog opens only when the form differs from the saved copy; "Draft not found" (with Back) for a missing draft, a draft of someone else or a published Cubemeet; tab card and Your drafts row open `/create-cubemeet?id=`. Android emulator checks all passed.

- Screen 12, Edit Cubemeet, for real (session 59): `update_cubemeet` (migration `20261219120000`, 36 pgTAP tests, on hosted), types regenerated, `updateCubemeet` and the edit mode of the create flow (form only, Save changes, Discard changes dialog, the Cubemeet page reloads on focus). Android emulator checks passed.

- Screen 13, Start, Conclude and Delete, for real (session 60): shared dialog `manage-cubemeet-dialog.tsx` (ready, working, error), migration `20261219140000` (`start_cubemeet`, `conclude_cubemeet`, `delete_cubemeet`, 34 pgTAP tests, on hosted), types regenerated, client functions in `cubemeets-api.ts`. Delete removes only the `cubemeets` row for now. Android emulator checks passed.

- Screen 14, Concluded Cubemeet page, for real (session 61): the screen 10 page with the status Concluded gets its own look (deeper navy header, laurel wreath around the cube in `cubemeet-wreath.tsx`, a quiet note "This Cubemeet is concluded and can't be changed."). No new route and no migration. Android emulator checks passed.

- Screen 15, Organizers (sessions 61 and 62: shell first, now real): route `/cubemeet-organizers?id=` (`organizers-screen.tsx`, `add-organizer-sheet.tsx`, `remove-organizer-dialog.tsx`, `organizer-parts.tsx`, `organizers-api.ts`) and a Manage or See all link on the Organizers heading of the Cubemeet page. Database: migration `20261219160000` (table `cubemeet_organizers`, a trigger for the creator row, `appoint_organizer`, `remove_organizer`, organizers may edit and start, notification type `organizer_appointed`; 51 pgTAP tests; on hosted; types regenerated). Client: `organizers-api.ts`, and the screen and the Add sheet read and write the database (sample data deleted). The organizer side of the client (session 63): the `organizer_appointed` notification row (own "Cubemeets" group), the Cubemeet page lists all organizers with Edit and Start for any organizer (Conclude and Delete creator only), the edit route accepts organizers (Community row locked for non-creators), and the Cubemeets tab lists Cubemeets where the person is an organizer with the Organizer chip. Android checks passed with two accounts (creator on the emulator, organizer on the phone).

## Current state (session 63, 19 Dec 2026)

- Git: check `git status` and `git log --oneline -5` first. Everything of screen 15 so far is committed and pushed (see `git log --oneline -5`; handoff 60 is the newest). Only the untracked `a.out` stays out (never commit it).

- Slice 1 and screens 11 to 14 are finished. On the Cubemeet page the creator of an Upcoming or Ongoing Cubemeet has Edit, Start (or Conclude) and Delete, all real.

- Next: the next screen (transfer?; see the screen list in `docs/design/README-design-brief-p5.md`). Renz sends ONE design picture at a time, only for the screen about to be built: ask which screen is next and for its picture. Build it as a shell first, then its database step.

- Open Phase 5 design questions (one at a time, only when relevant): orange "Draft" chip on tab draft cards; default cover image (placeholder cube now); retrofitting older screens (only on request); a "see more" for long descriptions on screen 10; card dates adding the year when it is not the current year (my choice, unconfirmed); the body lines of the screen 13 dialogs (my choice, unconfirmed).

- Later slices must extend `delete_cubemeet` (events, rounds, registrations, solves, link and QR code, participant notifications) and add the Concluded page rules.

Phase 5 screens after screen 15 (transfer) and Phases 6 to 13, see `docs/ROADMAP.md`. Events and Rounds screens wait for Phase 7.
