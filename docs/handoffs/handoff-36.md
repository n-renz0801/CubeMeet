# CubeMeet handoff 36 (9 Dec 2026)

You are continuing an in-progress project. Nothing from the previous chat carries over. Uploaded files usually contain only the docs and design pictures, NOT the app source. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For source or SQL, give him ONE clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## Read first, in this order
1. `CLAUDE.md` (rules, and the new "Standing design brief" at the end)
2. `docs/IMPLEMENTATION_STATUS.md` and `docs/DECISIONS_AND_OPEN_ITEMS.md` (newest sections last; newest wins)
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, `docs/PRD.md` (sections 4, 13, 14)
4. `docs/design/README-design-reference-p3e.md` and the `p3e-` pictures; the other design readmes and pictures

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Last CODE commit `f818e2b` ("chore(types): invitation and transfer tables, slice 3e on hosted"). Before it: `a18431b` (tests and trigger migration), `29b0b34` (docs), `5542862` (migration). The handoff docs commit comes on top. Only the untracked `a.out` stays uncommitted (never commit it).
- Slice 3e DATABASE is DONE: migrations `20261209150000_community_invitations_transfers.sql` and `20261209160000_close_invitations_on_join.sql` are on hosted, 395 local tests pass, types regenerated, `tsc` clean.
- Slice 3e APP is NOT started. The design is APPROVED (below). No further mockup approval is needed for what is described here.

## Design pictures
- The approved mockup is in `docs/design/` as `p3e-01` to `p3e-06` (rendered from the mockup in session 36, with the Accept button). Renz holds no other pending pictures.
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

## How to build (suggested order, one small step each)
1. Community page: new header and sections.
2. Invite people screen (route with a query parameter, for example `/invite-people?id=`) and the Invited section.
3. Invitation and transfer cards on the community page.
4. Edit community groups, transfer picker and dialog.
5. Notification rows.
- First ask for the source: the community route files under `src\app` (find them with `Get-ChildItem src\app -Recurse -File`), `src\features\communities\community-detail.tsx`, `community-detail-api.ts`, `community-people.tsx`, `src\components\ui\gradient-header.tsx`.
- Database calls: `invite_to_community`, `respond_to_community_invitation`, `withdraw_community_invitation`, `start_ownership_transfer`, `respond_to_ownership_transfer`, `withdraw_ownership_transfer`. Reads: `community_invitations`, `community_ownership_transfers` (RLS limits them), `notifications.community_id`. Both tables have two links to `profiles`, so fetch profiles separately or name the link in an embed.
- Every error code needs a short line: `not_signed_in`, `invalid_argument`, `cannot_invite_self`, `cannot_transfer_to_self`, `community_not_found`, `not_owner`, `user_not_found`, `already_member`, `has_pending_request`, `already_invited`, `too_many_pending`, `no_pending_invitation`, `transfer_pending`, `no_pending_transfer`, `transfer_outdated`.
- Loading, empty and error states follow the Friends screen.

## Open design questions Renz has NOT been asked
- Whether member rows on a community's detail screen open that person's profile (the profile screen exists, so this is a small step: one tappable question).
- Two older small questions: a one-line note on the community edit form that switching an approval community to open accepts all pending requests at once, and the community list order (most members first, then name, chosen by Claude).
- Requests on the Friends screen are sorted by NAME because it is not known whether `friendships` has a `created_at` column. If Renz wants newest first, ask for the column list of the table (`src\types\database.types.ts`, search for `"friendships": {` with `-Context 0,16`) before changing the query.

## Awaiting verification
- Everything from handoff 34 still applies: the error lines of the owner actions and Delete, the community form with the keyboard open, the load, empty and error states of the Communities list, the error lines of the friend buttons, the Friends screen edge cases (the "#" group, 100 or more friends, a person with no username, a very long name, "99+"), and all of it on iOS and web.
- The See all friends screen: Renz confirmed on Android that the list, the "You" chip and the tap on his own row work. Not seen: the empty state, the error state, a very long name in the title, 100 or more friends.
- NOT tested on hosted: names in scripts with combining marks (Thai, Devanagari) and any non-English community name.
- The hosted API max rows is believed to be 1000 (default); `fetchFriendsOf` and the Friends screen rely on it.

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

## Pictures come one at a time (owner rule)
This replaces anything above or in `docs/RECOVERY.md` that says to upload or open all pictures.
- Renz does NOT upload the `p3e-` pictures at the start, although they are in `docs/design/`. He sends ONE picture at a time, to save tokens.
- Build in picture order, `p3e-01` to `p3e-06`. Ask for `p3e-01-community-owner.png` first. Build that screen, wait until he confirms it works and it is committed, then ask for the next picture.
- Never ask for several pictures at once, and do not open the pictures of screens already built unless one is needed.
