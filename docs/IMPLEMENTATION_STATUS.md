# Implementation status (ACTIVE, condensed 9 Dec 2026)

Full per-handoff history (about 98 KB) is in `docs/archive/IMPLEMENTATION_STATUS-full-to-session52.md`: do not upload or read it unless needed. Keep THIS file under about 6 KB: when something is finished, fold it into "Done" in one line and delete its "state" text.

## Done
- Phases 0 and 1: Expo SDK 57 app, NativeWind, typed Supabase client, CLI linked to hosted (Singapore), ESLint and Prettier, docs set, `src/` structure, four native tabs, Sticker fonts and tokens, baseline security migration and guard test, generated types, local stack (`npx supabase test db`).
- Phase 2 (auth and profile): hosted setup, secure session storage, log-in, help screen, sign-up (live username check, password rules), email confirmation by 6-digit code, forgot password (code), forgot username, unconfirmed log-in redirect, Terms and Privacy drafts, Gmail SMTP, `account-email` and `login` Edge Functions, Profile tab, Edit profile, Settings (log out, sign out other devices), profile picture upload (`avatars` bucket). Account deletion is DESIGNED only.
- Phase 3 (communities): tables, RPC functions, tests; list, detail, form, people groups, member circle pictures, join, leave, remove, delete, ordering by name, member rows open the profile.
- Phase 4 (friends, search, notifications): friendships and notifications tables, Profile tab gradient header, notifications screen with inline actions, shared bell, another person's profile, Friends, See all friends.
- Slice 3e (invitations and ownership transfer): database, community page, Invite people, invitation and transfer cards, Edit community, notification rows.
- Phase 5 design-and-shell (NO database): screens 01 Cubemeets tab and states, 02 Create Basic Details, 03 Location sheet, 04 Dates and time zone sheet, 04b Community sheet, step flow, 05 Review, 06 Created, 07 Your drafts, 08 Delete draft dialog, 09 Leave without saving dialog (no autosave; Save draft only), 10 Cubemeet page (visitor view, session 54; adds `expo-clipboard` and `react-native-svg`). Android checks reported good for all.
- Last known test run: local `npx supabase test db` all passing as of slice 3e (older count 268 plus slice 3e tests); newest migration on hosted `20261209170000_list_communities_order_by_name.sql` (check `supabase/migrations` for anything newer).

## Current state (session 54, 10 Dec 2026)
- Git: session 54 committed screen 10 as "Add screen 10 Cubemeet page shell" (before it `1dbf654`). Check `git status` and `git log --oneline -5` first. Only the untracked `a.out` stays out. Session 53 built screen 09 (`leave-draft-dialog.tsx`, edits to `create-cubemeet-screen.tsx` and `review-step.tsx`).
- Not verified (screen 09): iOS swipe-back may skip the dialog; "changed since the last save" and resume at the saved step wait for the real build. Screen 10 (Android phone only): copy link, loading and error frames (`PAGE_SHELL_STATE`) and the sample frames (`PAGE_PREVIEW_ID`) not all looked at; iOS and web not checked.
- Shell switches, keep ALL at "ready": `SHELL_STATE`, `REVIEW_SHELL_STATE`, `DRAFTS_SHELL_STATE`, `DELETE_SHELL_STATE`, `LEAVE_SHELL_STATE`, `PAGE_SHELL_STATE` (screen 10; `PAGE_PREVIEW_ID` stays null).
- Session 54 built screen 10 as a shell (decisions section 9). Next: the real database for slice 1 (screens 01 to 09) plus the read side of screen 10 (owner, 10 Dec: do not finish all shells first). After that, screens 11 and later, each a shell followed by its database step (list in `docs/design/README-design-brief-p5.md`).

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
