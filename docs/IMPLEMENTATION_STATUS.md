# Implementation status (ACTIVE, condensed 9 Dec 2026)

Full per-handoff history (about 98 KB) is in `docs/archive/IMPLEMENTATION_STATUS-full-to-session52.md`: do not upload or read it unless needed. Keep THIS file under about 6 KB: when something is finished, fold it into "Done" in one line and delete its "state" text.

## Done
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, CLI linked to hosted (Singapore), ESLint and Prettier, docs set, `src/` structure, four native tabs, Sticker fonts and tokens, baseline security migration and guard test, generated types, local stack (`npx supabase test db`).
- Phase 2 (auth and profile): hosted setup, secure session storage, log-in, help screen, sign-up (live username check, password rules), email confirmation by 6-digit code, forgot password (code), forgot username, unconfirmed log-in redirect, Terms and Privacy drafts, Gmail SMTP, `account-email` and `login` Edge Functions, Profile tab, Edit profile, Settings (log out, sign out other devices), profile picture upload (`avatars` bucket). Account deletion is DESIGNED only.
- Phase 3 (communities): tables, RPC functions, tests; list, detail, form, people groups, member circle pictures, join, leave, remove, delete, ordering by name, member rows open the profile.
- Phase 4 (friends, search, notifications): friendships and notifications tables, Profile tab gradient header, notifications screen with inline actions, shared bell, another person's profile, Friends, See all friends.
- Slice 3e (invitations and ownership transfer): database, community page, Invite people, invitation and transfer cards, Edit community, notification rows.
- Phase 5 design-and-shell (NO database): screens 01 Cubemeets tab and states, 02 Create Basic Details, 03 Location sheet, 04 Dates and time zone sheet, 04b Community sheet, step flow, 05 Review, 06 Created, 07 Your drafts, 08 Delete draft dialog. Android emulator checks reported good for all.
- Last known test run: local `npx supabase test db` all passing as of slice 3e (older count 268 plus slice 3e tests); newest migration on hosted `20261209170000_list_communities_order_by_name.sql` (check `supabase/migrations` for anything newer).

## Current state (session 52, 9 Dec 2026)
- Git: HEAD `4641412` "Document screen 08 Delete draft dialog" (before it `afa812b`, `f637261`, `4de01f5`, `1b03fc3`). Only the untracked `a.out` stays out. The handoff 52 files and docs of this condensing step are committed by Renz: check `git status` and `git log --oneline -5` first.
- Screen 08 code (`delete-draft-dialog.tsx`, edits to `your-drafts-screen.tsx` and `drafts-sample-data.ts`) was written in another account and not seen here: read it before relying on the shell behavior after "Delete draft" or on the four-frame preview switch name (keep the default "ready").
- Next: screen 09 (autosave states), then the remaining Phase 5 screens in `docs/design/README-design-brief-p5.md` (24 screens, five slices), then the real BUILD (slice 1).

## Not verified (consolidated; do not repeat per session)
- iOS and web for almost everything, including Phase 5 shells (`boxShadow`, `borderCurve`, stacked-circle header glow, `Modal`); only Android emulator and the owner's Android phone were checked.
- Edge cases not seen on screen: very long names (community, person, Cubemeet, draft), large font scale, small screens, keyboard open, screen readers, empty/error/loading frames of several screens (switch the `*_SHELL_STATE` constant to view), 100+ friends, 100 pending invitations, deleted-account senders showing "Someone".
- Not tested on hosted: names in scripts with combining marks (Thai, Devanagari), non-English community names.
- tsc, lint and prettier were reported clean for screen 08; run both first next session anyway.

## Known issues
- Emulator-only: "Bluetooth keeps stopping" prompt and flickering wallpaper. `supabase_vector` restarts on Windows (harmless). `supabase gen types` prints an oxfmt hint (ignore).
- iOS 26+ draws the tab bar background itself (`NativeTabs` `backgroundColor` has no effect there).
- Typed routes: restart `npx expo start -c` after adding a route.
- Hosted test accounts and legal drafts: see "Before the app is shared" in `docs/DECISIONS_AND_OPEN_ITEMS.md`.

## Not started
Phases 5 (database part) to 13, see `docs/ROADMAP.md`. Events and Rounds screens wait for Phase 7.
