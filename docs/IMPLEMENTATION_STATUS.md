# Implementation status (ACTIVE, condensed 19 Dec 2026)

Full per-handoff history (about 98 KB) is in `docs/archive/IMPLEMENTATION_STATUS-full-to-session52.md`: do not upload or read it unless needed. Keep THIS file under about 6 KB: when something is finished, fold it into "Done" in one line and delete its "state" text.

## Done
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, CLI linked to hosted (Singapore), ESLint and Prettier, docs set, `src/` structure, four native tabs, Sticker fonts and tokens, baseline security migration and guard test, generated types, local stack (`npx supabase test db`).
- Phase 2 (auth and profile): hosted setup, secure session storage, log-in, help screen, sign-up, email confirmation by 6-digit code, forgot password and username, Terms and Privacy drafts, Gmail SMTP, `account-email` and `login` Edge Functions, Profile tab, Edit profile, Settings, profile picture upload. Account deletion is DESIGNED only.
- Phase 3 (communities), Phase 4 (friends, search, notifications), slice 3e (invitations and ownership transfer): built, Android verified.
- Phase 5 design-and-shell: screens 01 to 10 built as shells (session 54 finished screen 10).
- Phase 5 slice 1 DATABASE (sessions 55 and 56): `cubemeets` table (one table, `status` column), save and delete functions, pgTAP tests, types regenerated, rules in decisions section 9. Connected to the database: create flow (02 to 05), Community sheet (owner's communities only), Created (06), Cubemeet page (10, read side), Cubemeets tab (01) and Your drafts (07) with real delete (08), through `cubemeets-api.ts` and `cubemeets-list.ts`. Shell files and switches removed (sample data files, `created-cubemeet-store.ts`, `cubemeet-page-sample-data.ts`, `SAMPLE_COMMUNITIES`, `SHELL_STATE`, `DRAFTS_SHELL_STATE`, `DELETE_SHELL_STATE`, `PAGE_*`).
- Owner reported all emulator checks fine for the connected screens (session 56). Expo Go on his phone works when phone and laptop share the same Wi-Fi.

## Current state (end of session 56, 19 Dec 2026)
- Git: everything committed and PUSHED. Last commit `3da31a5` "Connect the Cubemeets tab and Your drafts to the database" (before it `1fa2f92`, `fd5051b`). Only the untracked `a.out` stays out. Check `git status` and `git log --oneline -5` first.
- NOT built yet in slice 1: **Resume Draft** (tab card and Your drafts row show an alert; the create flow must open a draft by id at its saved `draft_step`) and screen 09 for real ("changed since the last save", Save draft in the dialog). `LEAVE_SHELL_STATE` still lives in `leave-draft-dialog.tsx` (keep "ready" until then).
- Leftovers from the build list: move `InfoRow`, `Hairline`, `PillButton`, `dateTileOf` out of `review-step.tsx` into a shared file (`create-cubemeet-screen.tsx` has its own `dateTileOf` with a `DateTile` type: merge); screen 10 community card and organizer row links (`/communities/[id]`, `/users/[id]`) and the shared `Avatar` instead of initials: not confirmed done, check `cubemeet-screen.tsx`.
- Hosted database: the cubemeets migration is on `origin` and types were regenerated; confirm with `npx supabase migration list --remote=nkajmynmcusknfmgwlgj`. Last known local `npx supabase test db`: all passing as of the cubemeets tests (count not recorded).
- Next: Resume Draft plus screen 09 behavior; then the leftovers above; then screens 11 and later, each a shell followed by its database step (list in `docs/design/README-design-brief-p5.md`).

## Not verified (consolidated; do not repeat per session)
- iOS and web for almost everything in Phase 5 (`boxShadow`, `borderCurve`, `Modal`, the SVG cube); only the Android emulator and the owner's Android phone were checked. iOS swipe-back may skip the screen 09 dialog.
- Edge cases not seen on screen: very long names, large font scale, small screens, keyboard open, screen readers, 100+ friends, 100 pending invitations, deleted-account senders showing "Someone", lists of many Cubemeets (no paging yet), card dates across years.
- Not tested on hosted: names with combining marks (Thai, Devanagari), non-English community names.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and flickering wallpaper. `supabase_vector` restarts on Windows (harmless). `supabase gen types` prints an oxfmt hint (ignore).
- The free hosted Supabase project PAUSES after about a week of no activity: the app then shows "Can't reach Cubemeet" at log-in. Restore it in the dashboard (it was paused on 19 Dec 2026).
- iOS 26+ draws the tab bar background itself (`NativeTabs` `backgroundColor` has no effect there).
- Typed routes: restart `npx expo start -c` after adding a route.
- Hosted test accounts and legal drafts: see "Before the app is shared" in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

## Not started
Phase 5 screens 11 and later (edit, start, conclude, delete, concluded page, organizers, transfer) and Phases 6 to 13, see `docs/ROADMAP.md`. Events and Rounds screens wait for Phase 7.
