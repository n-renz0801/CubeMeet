# CubeMeet handoff 39 (9 Dec 2026)

You are continuing an in-progress project. Nothing from the previous chat carries over. Uploaded files usually contain only the docs and design pictures, NOT the app source. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For source or SQL, give him ONE clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`


## Read first, in this order
1. `CLAUDE.md` (rules, and the "Standing design brief" at the end)
2. `docs/IMPLEMENTATION_STATUS.md` and `docs/DECISIONS_AND_OPEN_ITEMS.md` (newest sections last; newest wins). The slice 3e sections are the last ones.
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, `docs/PRD.md` (sections 4, 13, 14)
4. `docs/design/README-design-reference-p3e.md` and the `p3e-` pictures; the other design readmes and pictures (but see "Pictures come one at a time" below)

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Slice 3e DATABASE is DONE (hosted, 395 local tests pass, types regenerated). Unchanged.
- Slice 3e APP, steps 1 to 4 are BUILT and checked on the Android emulator by Renz (iOS and web NOT checked):
  - Steps 1 to 3 (see handoff 38): community page, Invite people, invitation card, transfer card.
  - Step 4a (commit `1e005d8`): the Edit community screen from picture `p3e-04`: gradient header, groups Details, Who can join (two stacked radio cards), Save changes, Ownership, and the danger Delete community button set apart. Files: `community-edit.tsx` (screen shell and load states), `community-edit-form.tsx` (the groups), `community-delete.tsx` (now only the button, the error line and the existing dialog), route `src\app\communities\edit\[id].tsx` (no BackHeader).
  - Step 4b (commit `8c287fe`): the transfer picker at `/transfer-ownership?id=` (`src\app\transfer-ownership.tsx`, `transfer-ownership-screen.tsx`, `transfer-ownership-api.ts`), drawn like Invite people; friends first, search for anyone, primary Choose button on every row.
  - Step 4c (commit `7284526`): the confirm dialog from picture `p3e-05` (`transfer-confirm-dialog.tsx`), the shared `radio-card.tsx` (used by Who can join and by the dialog), and in `community-transfers-api.ts`: `startOwnershipTransfer`, `withdrawOwnershipTransfer`, `loadPendingTransfer` (plus the old `respondToOwnershipTransfer`). The Edit screen's Ownership group shows the Transfer ownership row, or, while a request is open, the person's row with "Waiting for an answer" and a tonal Withdraw. The details and the choices Claude made are in the decisions file, section "Slice 3e Edit community and ownership transfer, BUILT".
- Slice 3e still NOT built: step 5 (the two notification rows). `community-detail.tsx`, the picker and the Edit screen all work with the real functions now.
- Only the untracked `a.out` stays uncommitted (never commit it).
- Test data note: Renz tests transfers between two accounts. The OWNER of Cebu Cubers may be a different account than before (a transfer was accepted by SQL earlier, and the picker can now create real ones). Ask which account owns it before a test that needs the owner.

## Design pictures
- The approved mockup is in `docs/design/` as `p3e-01` to `p3e-06`. ALL SIX have now been sent and used: `p3e-01` (community page), `p3e-02` (invite people), `p3e-03` (invited person), `p3e-04` (Edit community), `p3e-05` (transfer confirm dialog), `p3e-06` (new owner card and the two notification rows).
- Step 5 needs NO new picture: use the lower half of `p3e-06` (the two notification rows: a 44 px rounded-square avatar of the sender, the text with the community name, the time, the unread tint). In the picture the rows read "<n> wants to make you the owner of <community>" and "<n> invited you to join <community>".
- Phase 4 pictures `p4-01` to `p4-06` were sent earlier (see `docs/design/README-design-reference-p4.md`); the See all friends screen has no picture. Renz sends one picture at a time, only when a screen is about to be built. After slice 3e, look at `docs/ROADMAP.md` and ask Renz what comes next; ask for its picture (ONE) before building.
- `03-detail-screen.png` (Phase 3) is superseded for the community page by this design.

## Approved design (complete)

### Shared look
- Header: the existing `GradientHeader` style, top to bottom `#1B3FB8` to `#3E6CF0`, white text. The content sheet is `surface` grey with 28 px top corners, pulled up by `HEADER_OVERLAP`. Status bar icons white while focused, dark on leaving. Header buttons are 44 px circles, white at 20 percent. Header chips are navy at about 30 percent with white text.
- Content: white groups with 16 px corners, no outlines or shadows, faint dividers (ink at 8 percent). Section headings are 18 px Bricolage Grotesque extrabold with ONE small primary-blue icon and, where useful, a gray count pill. No icons on rows beyond what is listed.
- People rows: 44 px rounded-square avatar, name, @username, one action or state on the right.
- Buttons: primary (blue), tonal (light blue, blue text), danger (pale red, red text). Rounded about 12 px in the mockup: reuse the shared `Button` and tell Renz if its shape differs.

### 1. Community page (everyone; replaces the BackHeader plus white card)
- Header: back circle on the left; for the OWNER a pencil circle on the right (label "Edit community"). Below: the 68 px generated emblem in a white ring, the full community name (22 px extrabold, wraps), two chips: member count and "Open" or "Approval". A faint oversized 3 by 3 sticker grid, rotated about 12 degrees, white at about 10 percent, sits top right (decoration, hidden from screen readers). No member circles.
- First card on the sheet: the description (if any), then ONE full-width button by state. Owner: primary "Invite people" with a person-add icon. Others keep the existing labels and behaviour: "Join community", "Request to join", tonal "Cancel request", tonal "Leave community" (with its confirm dialog).
- Owner only, section "Invited" (send icon, count): only while invitations are pending; rows with a tonal "Withdraw", no confirmation.
- Section "Join requests": existing rows and approve and decline circles, only while pending, new heading style.
- Section "Members" (people icon, count): existing rows, "Owner" tag, owner's "..." with inline Remove.
- Order on the sheet: card, Join requests, Invited, Members.

### 2. Invite people (new screen, owner only)
- Header: back circle, title "Invite people", line "to <community name>", a white search field "Find anyone by name" (2 or more letters, like the Friends screen).
- With the field empty: section "Friends" (count). With 2 or more letters: search results.
- Row state on the right: primary "Invite"; gray "Invited"; gray "Member"; and for someone who ASKED TO JOIN a primary "Accept" button (owner request) that approves the request (`respondToJoinRequest(communityId, userId, true)`) and then shows "Member". Declining stays on the community page.

### 3. Invited person
- Same community page. At the top of the sheet a card: inviter avatar, "<name> invited you to join" and the time, primary "Accept" and tonal "Decline". It takes the place of the Join or Request button.

### 4. Edit community (owner)
- Gradient header: back circle, title "Edit community".
- Groups: "Details" (id-card icon: name, description), "Who can join" (open-lock icon: two radio cards, Open "Anyone can join." and Approval "You approve each request.", the selected one tinted with a blue border), primary "Save changes", "Ownership" (crown icon: row "Transfer ownership", "The new owner has to accept.", chevron), then, set apart, the danger "Delete community" with a trash icon (existing delete flow).
- While a transfer is pending, the Ownership row is replaced by: the person's row with "Waiting for an answer" and a tonal "Withdraw".

### 5. Transfer: pick a person, then confirm
- Picker: looks like screen 2 (friends first, search for anyone), row action "Choose". Any registered user can be chosen, member or not.
- Dialog (new component, `ConfirmDialog` has no options): gradient top with the person's avatar and "Make <first name> the owner?"; two radio cards "Stay as a member" / "You remain in the community." (PRESELECTED) and "Leave the community" / "You're removed once <first name> accepts."; line "You stay the owner until <first name> accepts."; tonal "Cancel", primary "Send request".

### 6. New owner, and notifications
- On the community page, at the top of the sheet: a gradient card with a crown circle, "<name> wants to make you the owner", white "Accept" and navy-tint "Decline". No second confirmation. If the person also has an invitation, show the transfer card only.
- Notifications screen keeps its built design and gains two rows: "<name> invited you to join <community>" and "<name> wants to make you the owner of <community>". A tap marks it read and opens the community page.

## How to build (suggested order, one small step each). Steps 1 to 4 are DONE; the next one is step 5
1. DONE. Community page.
2. DONE. Invite people screen and the Invited section.
3. DONE. Invitation card and transfer card on the community page.
4. DONE. Edit community groups (4a), transfer picker (4b), confirm dialog, start and withdraw (4c).
5. NEXT. Notification rows on the Notifications screen: "<n> invited you to join <community>" and "<n> wants to make you the owner of <community>". Types `community_invitation_received` and `community_transfer_received`, with `notifications.community_id`. The rows look like the existing ones (44 px rounded-square avatar of the sender, bold name, text, time, unread tint with a blue dot and the "..." menu). A tap marks the row read and opens the community page (`/communities/<id>`). Ask for the notification screen source files first: run `Get-ChildItem src\features\notifications -Recurse -File | ForEach-Object { $_.FullName.Substring((Get-Location).Path.Length + 1) } | Set-Clipboard`, then ask for `src\app\notifications.tsx` and the notification screen, row and API files. Check how `notifications.community_id` is typed in `src\types\database.types.ts` (search with `Select-String -Path src\types\database.types.ts -Pattern '"notifications": \{' -Context 0,20`). Also check whether the profile bell or any other place maps notification types to text (a new type may need a case there). Decide what the row shows when the community was deleted (the column cascades, so the notification is gone too) and what a tap does when the sender's account is deleted ("Someone").
- After step 5: update the docs, then ask Renz about the open design questions below and about the next slice.
- Error codes of the transfer functions are mapped in `community-transfers-api.ts` (see the decisions file).

## Open design questions Renz has NOT been asked
- Whether member rows on a community's detail screen open that person's profile (the profile screen exists, so this is a small step: one tappable question).
- Two older small questions: a one-line note on the community edit form that switching an approval community to open accepts all pending requests at once, and the community list order (most members first, then name, chosen by Claude).
- Requests on the Friends screen are sorted by NAME because it is not known whether `friendships` has a `created_at` column. If Renz wants newest first, ask for the column list of the table (`src\types\database.types.ts`, search for `"friendships": {` with `-Context 0,16`) before changing the query.

## Awaiting verification
- Steps 1, 2 and 3: Android emulator confirmed by Renz. NOT checked: iOS, web, very long community names, a community with 100 invitations (`too_many_pending` line), a person whose account was deleted (an inviter or a sender shows as "Someone"), the invite screen with the keyboard open on a small screen, the error and loading states of the Invite screen and the Invited section, the load error state with a card on screen, a person with both a pending join request and an invitation (Cancel request is hidden until they decline: Claude's choice, not asked), a person with both an invitation and an ownership offer on a small screen.
- Everything from handoff 34 still applies: the error lines of the owner actions and Delete, the community form with the keyboard open, the load, empty and error states of the Communities list, the error lines of the friend buttons, the Friends screen edge cases (the "#" group, 100 or more friends, a person with no username, a very long name, "99+"), and all of it on iOS and web.
- The See all friends screen: confirmed on Android (list, the "You" chip, the tap on his own row). Not seen: the empty state, the error state, a very long name in the title, 100 or more friends.
- NOT tested on hosted: names in scripts with combining marks (Thai, Devanagari) and any non-English community name.
- The hosted API max rows is believed to be 1000 (default); `fetchFriendsOf` and the Friends screen rely on it.
- Slice 3e step 4 (Android confirmed by Renz): the Edit screen, the picker, the dialog, the pending row and Withdraw. NOT checked: iOS, web, a very long community name or person name in the dialog title and header, a person with no picture in the dialog (initial only), the picker with 100 or more friends, the load error and loading states of the picker and of the Ownership group, the error lines of Send request and Withdraw (only the generic one could be provoked), the Android Back button on the dialog, the form with the keyboard open on a small screen, a pending request to a deleted account (shows "Someone"), "Leave the community" accepted by the new owner (the old owner is removed: check the community page of the old owner afterwards and that his Edit screen no longer opens).
- Not tested end to end: the new owner accepting while the old owner has the Edit screen open.

## Still open
- Open items 1 to 5, 7 and 8 (later phases), 9, 10, 13, 15. Open item 6 (account deletion) is designed and partly prepared, not built: it must call `release_user_communities` AND `release_user_social` and delete the avatar file through the Storage API with the service role.
- Anti-spam gap: the cap of 100 pending requests does not stop send, reject, send again to the same person (a notification each time). The same gap exists for invitations (invite, decline, invite again). Revisit before the app is shared.
- Not decided: when the older screens get the gradient header (retrofit later). The Communities list still draws its own header.
- Security notification emails and sign-out of other sessions after a reset are deferred (PRD section 15). The PRD was not changed for the leave-or-stay choice of a community transfer.

## Before the app is shared
Delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`): auth user, leftover profile row AND any files in their `avatars` folder. Because profiles has no link to the auth users table, also check no `communities`, `community_members`, `friendships`, `notifications`, `community_invitations` or `community_ownership_transfers` rows are left for them. Delete the test communities with this SQL in the dashboard SQL Editor: `delete from public.communities where description = 'Test data, delete later';`. The communities Renz made through the form ("Cebu Cubers", "Antipolo City Cubers", "Antipolo City Cuberss") and the extra member rows in Cebu Cubers also need deleting. Hosted test data from the notification, friend and invitation tests must go too. Review the legal drafts against the built features, buy a domain and move email to a domain-verified provider.

## Working notes
- Renz cares how the app looks. If a design contradicts an approved rule, say so and ask with ONE tappable question. If you make a design choice yourself, say so plainly. He tunes colors by feel in rounds: keep contrast at 4.5:1 and tell him when a request would break it.
- Ask one fact per question and number them. He answers "all good", "yes" or one word: ask for exact one-line facts and say which checks matter most. When you ask for a command's output, name the exact command. He sometimes sends only some outputs: re-ask the missing item briefly. In session 35 he answered every tappable question well; use `ask_user_input_v0` for single choices and ask the rules of a feature one question at a time.
- Give commands only in code blocks and say where to run them (PowerShell in the repo, the Supabase dashboard SQL Editor in the browser, the emulator). The dashboard SQL Editor shows only the LAST query's result when several run together.
- `git --no-pager diff --stat`. Plain `git commit -m` commands, no trailers. Stage files by name; never commit `a.out`. Give `git status` and `git log --oneline -5` as two separate commands.
- Delivery that works (sessions 31 to 35): file cards with a step prefix (`4d2-`, `3e1-`), then ONE PowerShell block: `$dl`, `$root`, `Test-Path` (expect False for new destinations, True for the downloads), `Move-Item -Force -LiteralPath`, a guarded `.ps1` for edits to existing files, `npx prettier --write`, `npx tsc --noEmit`, `npx expo lint`, `git --no-pager diff --stat`, `git status`, then the commit. The guarded scripts of session 35 (`4d2-edits.ps1`, `4d2-docs.ps1`) use two helpers you must rewrite if needed: `Edit-File` (a list of `@{ Old = ...; New = ... }` needles stored in single-quoted here-strings assigned to separate variables, line endings normalized with `[char]13` and `[char]10`, changes a file only when EVERY needle occurs exactly once, prints OK or SKIPPED, writes UTF-8 without BOM, restores CRLF) and `Add-Section` (appends a section at the end of a doc, skipped when the heading exists). The user preference: apply code changes directly to files and deliver the updated files; a guarded script delivered as a file counts.
- Clipboard commands that worked: `Select-String -Path docs\PRD.md -Pattern "invit|ownership|transfer" -Context 1,2 | Out-String | Set-Clipboard`; a script that finds function bodies with `IndexOf("create function public.<name>")` and `Substring`; `Get-Content -TotalCount 90` of an existing test. `Set-Clipboard` leaves the clipboard UNCHANGED when its input is empty. Ask for ONE clipboard command at a time.
- Migrations: write the file by hand with a name that sorts after `20261209150000_community_invitations_transfers.sql`. Then `npx supabase migration up`, `npx supabase test db` (all files must pass), commit, hosted dry run, push, migration list, regenerate types. Never `config push` without reading `config diff`.
- A file whose name has brackets (`src\app\users\[id].tsx`): move it with `[IO.File]::Move(source, destination)`, create the folder first, leave it out of the `npx prettier --write` list, stage its FOLDER. The new routes use query parameters instead (`src\app\their-friends.tsx`, id in `?id=`), which avoids brackets.
- Screens with a gradient header follow `friends-screen.tsx` and `person-friends-screen.tsx`: `GradientHeader` outside the `ScrollView`, the `ScrollView` pulled up by `HEADER_OVERLAP` with 28 px top corners, the status bar set to light in `useFocusEffect` and back to dark on leaving. Load data in promise callbacks (lint rule `react-hooks/set-state-in-effect`). `friends-screen.tsx` exports `groupByLetter`, `StateBlock` and `ErrorBlock`; `FriendRow` has the optional prop `isYou`.
- After adding a route or changing `tailwind.config.js`: stop the dev server, run `npx expo start -c`, then `npx tsc --noEmit` in a second terminal.
- SQL CAN be tested in the sandbox (done in session 36): `apt-get install postgresql-16 postgresql-16-pgtap`, stub the roles, `auth.uid()` and `public.profiles` (with a select grant and policy), apply the pasted migrations and run the tests. His local run is still the real check. App code cannot be type-checked here; the sandbox has no `pwsh`, so keep guarded scripts simple.
- Plain commit messages without trailers.
- Never ask for secrets. Check current Supabase and Expo docs before writing an auth, Storage, picker, Realtime or database call.
- The first hosted CLI call fails with `TransportError` most of the time: Renz reruns the same command.
- The status bar: Profile, Notifications, another person's profile, the Friends screen and the See all friends screen set the icons to white while focused and back to dark on leaving.
- Downloads can hold OLDER files with the same name from earlier sessions (a docs script once ran the old copy and changed nothing). Give every delivered file a prefix that is new for the session (session 37 used `3e1-`, `3e2-`, `h37-`; session 38 used `3e3-`, `3e4-`, `3e5-`, `h38-`; session 39 used `3e6-` to `3e9-` and `h39-`); next session use `3e10-` and so on, and for scripts pick the newest copy.
- Replacing the route `src\app\communities\[id].tsx` works with `[IO.File]::Copy($source, $route, $true)` and then `Remove-Item -LiteralPath` on the download. `Test-Path $array` prints one line per path.
- I replace whole files instead of patching when I have the full current text (the repo copy may differ only by Prettier formatting). Ask for a file before replacing it if it was not shown in this session.
- The shared `Button` has 8 px corners (the mockup shows about 12); Renz has not objected. Row buttons in the new screens use the same 8 px.
- Reusable pieces: `StateBlock` and `ErrorBlock` and `groupByLetter` from `friends-screen.tsx`; `fetchFriendsOverview`, `searchPeople` and the `Person` type from `friends-list-api.ts`; `PersonItem`, `SectionTitle`, `PeopleGroup` are private to `community-people.tsx`; `loadInviteData` and `loadInviteSets` in `invite-people-api.ts`. The transfer picker (step 4) should reuse the layout of `invite-people-screen.tsx` with the row action "Choose".
- Learned in session 38: (1) the generated types quote their names, so search them with `Select-String -Path src\types\database.types.ts -Pattern '"community_ownership_transfers": \{' -Context 0,9` (the unquoted pattern finds nothing). (2) The `rpc` calls are typed, so `npx tsc --noEmit` fails when an argument name is wrong: an assumed name such as `p_community_id` or `p_accept` is checked by `tsc`, no need to ask for it. If a Select-String for a function's arguments comes back empty, search the bare function name instead. (3) `formatNotificationTime(iso)` in `src\features\notifications\notification-time.ts` is the shared time line. (4) `GradientHeader` exports `HEADER_START`, `HEADER_END` and `HEADER_OVERLAP`. (5) Ionicons has no crown: use `MaterialCommunityIcons` `crown-outline` from `@expo/vector-icons`. (6) The shared `Button` has no variant for a colored surface; the transfer card has a small private `CardButton`. (7) Whole-file replacement worked three times in a row with no Prettier changes.
- Design skills: read them again as `CLAUDE.md` says and tell Renz which were used. In session 39 `frontend-design`, `impeccable`, `design-system`, `brand` and `ui-ux-pro-max` were read, only the opening part of each.
- Learned in session 39: (1) `react-hooks/exhaustive-deps` warns about an UNNECESSARY dependency in `useCallback`: a retry counter that is not read inside the callback must not be in the array. The Edit form reloads the pending transfer with `useFocusEffect` and a pure helper `nextPending(previous, result)`; Retry calls the loader directly. (2) The argument names `p_community_id`, `p_user_id` and `p_leave_after` of `start_ownership_transfer`, and `p_community_id` of `withdraw_ownership_transfer`, passed `tsc`. (3) `Avatar` takes `name`, `path` and `size`; the dialog puts it in a white ring (`rounded-[20px] bg-card p-1`). (4) `ConfirmDialog` is red-action only; the transfer dialog is its own `Modal` component. (5) Replacing four or five files at once with `[IO.File]::Copy($src, $dest, $true)` and then `npx prettier --write` worked; Prettier only reformats the line widths. (6) The picker returns with `router.back()` after a successful Send request; the Edit screen reloads the pending row on focus, so no params are passed. (7) `community-form.tsx` still has an unused `edit` mode branch (Create mode uses the file); remove it in a later small cleanup if Renz wants.

## Pictures come one at a time (owner rule)
This replaces anything above or in `docs/RECOVERY.md` that says to upload or open all pictures.
- Renz does NOT upload pictures at the start, although they are in `docs/design/`. He sends ONE picture at a time, to save tokens. The `scripts/prepare-upload.ps1` upload folder contains every picture, so some may be there anyway: ask for the one you need only if it is NOT in `/mnt/user-data/uploads`, and do not open pictures of screens already built.
- All slice 3e pictures are in (see "Design pictures"). Never ask for several pictures at once.
