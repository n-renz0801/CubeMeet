# CubeMeet handoff 47 (9 Dec 2026)

You are continuing an in-progress project. Nothing from the previous chat carries over. Uploaded files usually contain only the docs and design pictures, NOT the app source. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. For source or SQL, give him ONE clipboard command: `$files = @("path1", "path2"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard`

## Read first, in this order
1. `CLAUDE.md` (rules, the "Corner radius scale" rule and the "Standing design brief" near the end)
2. `docs/IMPLEMENTATION_STATUS.md` and `docs/DECISIONS_AND_OPEN_ITEMS.md` (newest sections last; newest wins). The last sections are "Phase 5 Community picker sheet, brief written", "Corner radius scale, general rule", "Phase 5 screen 04b, Community bottom sheet, shell BUILT", "Additional notes dropped" and "Phase 5 creation flow and Review, plan" (session 47). Earlier Phase 5 sections: "Phase 5 Create Cubemeet flow, owner decisions", the five "Phase 5 screen 02" sections, the screen 03 and 04 sections.
3. `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/RECOVERY.md`, `docs/PRD.md` (sections 4, 5, 13 and 14; section 5, Cubemeet management, holds the rules for this phase)
4. `docs/design/README-design-brief-p5.md` (screen list of Phase 5) and `docs/design/README-design-reference-p5.md` (pictures)
5. `docs/design/README-design-reference-p3e.md` and `README-design-reference-p4.md` (the look of the built screens; see "Pictures come one at a time" below)
6. The last section of THIS file, "Code the next session needs": the current source of the Create Cubemeet screen, its step indicator and its route (the app source is NOT in the upload).

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet` (Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`).

## State at handoff
- Phases 3 (communities) and 4 (friends, search, notifications) are COMPLETE on Android.
- Phase 5 (creation, roles, sharing, cover images) is in a DESIGN-AND-SHELL pass: each screen is designed, then built as a shell with fixed sample data and NO database. Built: screen 01 (the Cubemeets tab and its states; `SHELL_STATE` in `src\features\cubemeets\cubemeets-sample-data.ts` must stay "ready"), screen 02 (Create Cubemeet, Basic Details), screen 03 (Location sheet), screen 04 (Dates and time zone sheet) and screen 04b (Community sheet, new in session 47). The Location row now has a detail line. The Android emulator check by Renz: "all works".
- Session 47 changes: (1) Apple-style CORNER RADIUS SCALE applied to the Create screen, Location sheet and Dates sheet, and made the rule for ALL new screens (section "Look of the corner scale" below); commit `a3c4514`. (2) Community sheet built (`community-sheet.tsx`) and the Community row opens it. (3) Additional notes DROPPED from the PRD and the brief. (4) Renz chose to KEEP the plan for Events and Rounds: "Coming later" placeholder steps now, the real screens in Phase 7.
- Expected state of git (ask for `git status` and `git log --oneline -5`, two separate commands): `a3c4514` is the last commit known to be made. The Community sheet commit ("Add Community bottom sheet and Location detail line to Create Cubemeet": `community-sheet.tsx` new, `create-cubemeet-screen.tsx` changed) was NOT confirmed (his first attempt failed because two commands were pasted on one line). The docs scripts `s47d` (radius rule), `s47f` (Community section), `s47g` (drop Additional notes) and `s47h` (status and flow plan) and the handoff files are expected UNCOMMITTED or not yet run: check `git status`. Never commit `a.out`.
- `npx tsc --noEmit` and `npx expo lint` were CLEAN after the Community sheet (session 47).
- NEXT: the Create flow steps and screen 05, Review (the picture is ready, see below). No database work has started. The rule stands: no migration until the rules are answered one question at a time and written in the decisions file.

## What comes next
1. Ask for `git status` and `git log --oneline -5` (two separate commands, each in its own code block: in session 47 he pasted two on one line and the commit failed). Make sure the Community sheet code commit and the docs commit are done before new work.
2. Ask for the REVIEW picture (ONE picture; check `/mnt/user-data/uploads` first; suggested file name `docs/design/p5-05-review.png`). Renz made it with another AI from the brief in the decisions file, section "Phase 5 creation flow and Review, plan". Compare it with the written rules and the brief, list where it differs, and read his answers. Do not redraw a mockup. The corner radius scale wins over the picture's corners.
3. Build the creation flow as ONE route with a step state (no shared store yet, no database): keep `src\app\create-cubemeet.tsx` and put `step` (0 to 3) in `CreateCubemeetScreen`. Step 0 is today's Basic Details (Next goes to step 1). Steps 1 and 2 (Events, Rounds) are "Coming later" placeholders: a short note and a Continue button (Claude's proposal from session 43, NOT confirmed: say so and let him react). The header back circle goes one step back (on step 0 it leaves the screen as today). `CreateStepIndicator` takes `current` (0 to 3) and is not tappable. Step 3 is Review (screen 05) from the picture: grouped summary with an "Edit" action per group that returns to step 0, a notice that the Cubemeet goes live at once as Upcoming, the primary "Create Cubemeet" and the secondary "Save draft" (both only a message in the shell). Frames to support from the picture: complete, minimal (only a name), creating (loading, buttons disabled), error ("Could not create the Cubemeet. Try again."), switched by a constant like `SHELL_STATE`. Review must show the name as required: with an empty name "Create Cubemeet" shows the same hint as Next.
4. For the Review summary you need `formatDatesRow`, `DatesValue` and the "how others will see it" text. They live in `src\features\cubemeets\dates-model.ts` and `dates-sheet.tsx`, which are NOT in this handoff: ask for `dates-model.ts` with ONE clipboard command (and `dates-sheet.tsx` only if the preview logic is not in the model). `formatLocation` and the new local `locationDetail` (in the Create screen) give the location lines; `formatCommunity` is exported by `community-sheet.tsx`.
5. Then screens 06 (Created), 07 (Your drafts), 08 (Delete draft dialog), 09 (autosave states). Open design questions to ask ONE at a time (tappable): the name of an unnamed draft (the shell shows "Untitled draft"); what "See all" on Drafts opens; the default cover image; screen 09 (how a person learns that a draft saved or failed to save, now that the chip is gone); whether the Cubemeets tab cards get the same `boxShadow` as screen 02.
6. When the screens are approved, the real BUILD starts with slice 1 in a normal build session: rules first, then the migration, tests, and replace the sample data (delete `cubemeets-sample-data.ts` and `SAMPLE_COMMUNITIES` in `community-sheet.tsx`). The limits in the shell (name 100, description 500; location fields 100, 200, 500, 50, 300) are NOT confirmed; the PRD gives none. Which communities the real Community sheet offers (every membership or only where the person may organize) is open.
7. At the start ask NOTHING about "design only or shell": he chose "design each screen, then build it as a shell right after". Renz asked "why can't Events and Rounds be built yet?": there is no technical block; the rules (PRD sections 7 to 9) are not asked yet and the screens are large; he chose to keep the plan and wait for Phase 7.
8. Older screens are NOT restyled to the corner scale until he asks (list in the decisions section "Corner radius scale, general rule"). Offer one screen at a time when it fits.

## Design pictures
- Phase 5: `p5-01-cubemeets-tab.png` and `p5-01b-header-reference.png` (screen 01, used); `p5-02-create-basic-details.png` (screen 02, used); `p5-03-location.png` (screen 03, used); `p5-04-dates-time-zone.png` (screen 04, used); `p5-04b-community.png` (the Community sheet, used in session 47; Renz was to save it in `docs/design/` and add a line to `README-design-reference-p5.md`: check it is there); the REVIEW picture (screen 05, ready, NOT seen yet: he sends it in the new session; suggested name `p5-05-review.png`). Renz saves pictures in `docs/design/` himself; if one is missing from the upload, say so. Earlier: slice 3e `p3e-01` to `p3e-06` and Phase 4 `p4-01` to `p4-06` were sent and used.

## Look of the corner scale (owner rule, session 47; newest wins over older radii)
- Renz found the rounded corners exaggerated and asked for the Apple way. Approved on the emulator ("I like the corner rounding now") and made a GENERAL rule for all screens (decisions section "Corner radius scale, general rule", and `CLAUDE.md`).
- Scale: sheet top corners 28; cards and groups 16 (`rounded-2xl`); input boxes and anything nested inside a padded card 10; icon and date tiles about 22 percent of the side (48 px tile: 11, 56 px tile: 12); a segmented switch thumb is the track radius minus the padding (track 12, thumb 9 with 3 px padding); circles (close, header buttons) and the confirm pill fully rounded. Inner shapes: the outer radius minus the padding (concentric). `borderCurve: "continuous"` is set on the shadowed cards and boxes (iOS only).
- Claude's choices not yet seen on a screen: dialog cards 16 (older dialogs are 20), small row buttons 10, avatars keep 29 percent. The shared `Button` still has 8 px corners; older screens (Communities list and Cubemeets tab cards 20, community detail card 20, dialogs 20, emblem 30 percent) are NOT restyled until he asks.
- Built with it: Create screen (compact cards `px-4 py-1` for the row groups), Location sheet, Dates sheet, Community sheet.

## Look of the Community sheet (session 47; newest wins)
- Modal bottom sheet over Create, same pattern as Location and Dates: 28 px top corners, page tint `CREATE_PAGE_BG`, plain header (grabber, title "Community", 44 px close circle), the line "Choose where this Cubemeet belongs. You can change it later.", then a scroll area (at most 60 percent of the window height) and the gradient pill "Confirm community" (always enabled).
- One white card with "Independent" ("Not part of any community.", the default); the heading "Your communities" with a count pill; one white card of rows: a radio mark (filled blue with a check when selected, ring `#7C8DB5` otherwise), the generated 3x3 `CommunityEmblem` at 44 px, the name, "<n> members" ("1 member"), a pale tag "Owner" or "Member" (navy on `#F5F7FF`, thin border). The selected row is tinted `#E3EAFB`. No communities: the group is replaced by a card with the heading "No communities yet" and the line "Join or create a community and it will show up here. This Cubemeet will be independent." No search (working choice).
- Exports of `community-sheet.tsx`: `CommunitySheet`, `SAMPLE_COMMUNITIES` (shell data), `CommunityChoice` (`string | null`, null is Independent), `DEFAULT_COMMUNITY`, `formatCommunity(choice)` returning `{ value, detail }`. The Community row shows the name and the role as its detail line.
- Location row detail line: the address under a venue name; "Physical" when only a venue or only an address; the meeting link for an online Cubemeet; nothing otherwise (`locationDetail` in the Create screen).

## Look of the Dates sheet and the Create rows (owner requests, session 46; newest wins)
- Dates and time zone is a modal bottom sheet like Location. ONE white card holds Start, End and Time zone separated by hairlines; the date field takes the free width, the time field is a fixed 116 px, no chevrons, 16 px medium values. Under the card a tinted result card "How others will see it": the date large (20 px), the time under it, then the muted original time and zone. Every date is written "Thu, 10 Dec 2026" (one pattern built from Intl parts) and every time with `formatFieldTime`.
- Create screen rows have three levels: a small gray caption, the value (16 px medium; gray while unset), an optional muted detail line. The Dates row shows the date first ("Friday, 11 December 2026" for one day, "Thu, 10 Dec - Fri, 11 Dec 2026" for several) and "09:00 - 10:00 - Manila" under it; once a date is set the icon square becomes a date tile (month over day). Details: decisions file, section "Phase 5 screen 04, final state after polish".

## Look of the Location sheet (owner requests, session 45; newest wins)
- Modal bottom sheet over Create Cubemeet, 28 px top corners, page tint `#F3F6FE`, a plain header (grabber, the title "Location" and a 44 px close circle), no blue band. Style of the reference picture: a white switch card with three fully rounded pills (Physical, Online, Not specified; the selected one a deep blue gradient), icons at the left of the field labels, pale boxes with a very SUBTLE border (`#C3CDEE`, owner choice over the 3 to 1 rule), a pale blue callout for the link note, a rounded gradient "Confirm location" button. Focus is a 2 px blue border and error a 2 px red one.
- Hint line "All fields are optional." instead of "(optional)" labels. The sheet keeps what was typed when closed; only Confirm writes the row.

## Look of the Create Cubemeet screen (owner requests, session 44; newest wins)
- Header: the lighter blue with floating cubes of the picture; the blue part ends at the title row and the fade finishes before the four steps, which sit on the pale part, 32 px under the title row. Backdrop sizes come from the safe-area inset (`TITLE_ROW`, `FADE_BELOW_TITLE` in `create-header-backdrop.tsx`). The page background is the header's pale blue `#F3F6FE` (`CREATE_PAGE_BG`).
- Organization: three groups with headings (Details: name and description; Where and when: Location, Dates and time zone; Extras: Community, Cover image), one primary Next, no Back button, no autosave chip, no Additional notes.
- Inputs: the picture's pale blue boxes (`#F5F7FF`, 14 px corners) with a darker blue-gray border (`#7C8DB5`, about 3.4 to 1) so the visible-border rule holds; counter inside the box for the tall field and under the box for the name. The shared `TextField` was not changed.
- Cards: no outline, a blurred drop shadow made with the `boxShadow` style. The value Renz chose on the emulator: `const CARD_SHADOW = { boxShadow: "0px 4px 8px rgba(11, 31, 102, 0.08)" } as const;`. He asked for "no outline" and a "subtle, blurred" shadow; `elevation` cannot blur on Android, `boxShadow` can.
- He accepted that I tell him where a request breaks an earlier rule, and then follows his request.

## Look of the Cubemeets area (owner requests, session 42; newest wins)
- Renz wants a PREMIUM, iOS-style look. He gives reference pictures and wants them copied closely: measure colors from his picture instead of guessing.
- Header: large title, bright cobalt backdrop with a left glow and a lower-right wave (colors in the decisions section), pale bell circle with a red badge, search as a pale pill at the top of the sheet, sheet corners 28 px.
- Cards: 20 px corners, white, with a barely-there shadow. He said twice that shadows were too noticeable: keep them very faint, and when in doubt make them fainter.
- Status chips carry the word; purple for Upcoming. Contrast 4.5:1 for text.

## Approved design of slice 3e (complete, ALL BUILT; kept for reference)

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
- Notifications screen gains two rows (now with Accept and Decline inside the row, see the decisions file): "<name> invited you to join <community>" and "<name> wants to make you the owner of <community>". A tap marks it read and opens the community page.

## Awaiting verification
- Steps 1, 2 and 3: Android emulator confirmed by Renz. NOT checked: iOS, web, very long community names, a community with 100 invitations (`too_many_pending` line), a person whose account was deleted (an inviter or a sender shows as "Someone"), the invite screen with the keyboard open on a small screen, the error and loading states of the Invite screen and the Invited section, the load error state with a card on screen, a person with both a pending join request and an invitation (Cancel request is hidden until they decline: Claude's choice, not asked), a person with both an invitation and an ownership offer on a small screen.
- Everything from handoff 34 still applies: the error lines of the owner actions and Delete, the community form with the keyboard open, the load, empty and error states of the Communities list, the error lines of the friend buttons, the Friends screen edge cases (the "#" group, 100 or more friends, a person with no username, a very long name, "99+"), and all of it on iOS and web.
- The See all friends screen: confirmed on Android (list, the "You" chip, the tap on his own row). Not seen: the empty state, the error state, a very long name in the title, 100 or more friends.
- NOT tested on hosted: names in scripts with combining marks (Thai, Devanagari) and any non-English community name.
- The hosted API max rows is believed to be 1000 (default); `fetchFriendsOf` and the Friends screen rely on it.
- Slice 3e step 4 (Android confirmed by Renz): the Edit screen, the picker, the dialog, the pending row and Withdraw. NOT checked: iOS, web, a very long community name or person name in the dialog title and header, a person with no picture in the dialog (initial only), the picker with 100 or more friends, the load error and loading states of the picker and of the Ownership group, the error lines of Send request and Withdraw (only the generic one could be provoked), the Android Back button on the dialog, the form with the keyboard open on a small screen, a pending request to a deleted account (shows "Someone"), "Leave the community" accepted by the new owner (the old owner is removed: check the community page of the old owner afterwards and that his Edit screen no longer opens).
- Not tested end to end: the new owner accepting while the old owner has the Edit screen open.
- Notification rows and inline actions (session 40, Android confirmed by Renz): NOT checked: iOS, web, a very long community or person name in a row and in the chip, a row whose sender account is deleted (shows "Someone"; a friend request from a deleted account has no buttons), the 100 row limit, a failed state lookup (rows then show no buttons), a friend request sent again after a decline (the old row reads "Request closed"), the height of the shared `Button` in the row on a small screen, the bold community name against `p3e-06` (the picture was not in the session 40 upload), answering from two devices at once.

## Session 41 additions to "Awaiting verification"
- Reported by Renz: the Communities list order on the Android emulator (good), and the note on the Edit community form (all checks passed).
- NOT reported: the three member-row checks (tap opens the profile, the owner's "...", Remove, Cancel and Owner tag do not, a tap on his own row opens the Profile tab).
- NOT checked: iOS and web for all of the above; a very long community name with the new note; the member row with a person who has no picture or no username.

## Session 42 additions to "Awaiting verification"
- Renz confirmed `tsc` and lint clean for the final screen file (p5h). He moved on to the handoff without describing the last look: the p5h changes (fainter shadows, taller header, 28 px sheet corners) were NOT reported as seen on the emulator.
- NOT checked: iOS and web for the whole tab (shadows use `shadow*` props: web may warn), Android shadow softness, a long Cubemeet name, a long draft name with the 84 px text column, the switch with a large font scale, the signed-out view, the empty state (make `SAMPLE_CUBEMEETS` empty to see it), the red bell badge with 99+ unread, Profile and Friends headers after the shared-file changes (they should look as before).

## Session 43 additions to "Awaiting verification"
- Reported by Renz: the loading, empty and error states of the Cubemeets tab on his Android phone (Expo Go): all good.
- NOT checked: iOS and web for the tab and its states, the signed-out view, a long Cubemeet name, a long draft name, the switch with a large font scale, the red bell badge with 99+ unread.
- Whether Renz ran the two commits (code, then docs) at the end of session 43 is not confirmed: check `git log --oneline -5`.

## Session 44 additions to "Awaiting verification"
- Reported by Renz: the first version of screen 02 passed all emulator checks; he then asked for the header change, the grouped layout, no Additional notes and the shadow, and chose the final shadow value himself on the emulator.
- NOT checked: `npx tsc --noEmit` and `npx expo lint` for the final files; iOS and web for screen 02 and for `boxShadow` (Android 9 and newer is needed for the blur); the Create screen with a large font scale, on a small screen and with the keyboard open (the Next button bar); a notch iPhone header (the backdrop uses the safe-area inset); the long-name case; the Create card on the signed-out tab (the Create screen has no sign-in check yet); the Back route when the screen is opened directly; screen readers on the step indicator.
- Whether Renz ran the final commits after this handoff is not confirmed: check `git log --oneline -5`.

## Session 45 additions to "Awaiting verification"
- NOT checked: `npx tsc --noEmit` and `npx expo lint` for `location-sheet.tsx` and the changed screen file; the five emulator checks (open and default type, keyboard clearance on Android with the `KeyboardAvoidingView` padding, close keeps typed text, the link error and empty link, the row value after Confirm); iOS and web (Modal and `boxShadow`); the sheet on a small screen (the field area is limited to half the window height and scrolls); a long venue name in the row; screen readers on the switch (`tab` roles); the Android back button closing the sheet.
- Reported by Renz: the border change to `#C3CDEE` (`Edit-One` printed OK); nothing about how the sheet looks.

## Session 46 additions to "Awaiting verification"
- Supersedes the screen 03 and 04 lines of session 45: `tsc` and lint were clean at `c5d294f`; Renz reported all good on the Android emulator for the Location sheet, the Dates and time zone sheet and the new Create rows.
- NOT checked: iOS inline date picker and the iOS layout of the sheet; web (the `picker-panel.web.tsx` input is untested); a day change across zones (the end falls on another day for the viewer, and the day prefix on the original line); a zone far from Manila in the preview (for example New York, Tokyo); the keyboard with the time zone search on a small screen; screen readers on the picker fields and the new rows; the sheets and rows with a large font scale; a long venue name and a long date range in the Create rows; the Community row after its sheet is built.

## Session 47 additions to "Awaiting verification"
- Reported by Renz: "All works" on the Android emulator for the Community sheet (open, default Independent, choose Cube Club PH and Confirm, close without confirming) and the Location detail line; he also liked the corner scale on the Create screen and the Location and Dates sheets. `tsc` and lint were clean.
- NOT checked: iOS and web (the corner numbers are the same, the curve differs); the "No communities yet" state (empty `SAMPLE_COMMUNITIES` to see it); a very long community name; a large font scale; 20 or more communities; screen readers on the radio group; the Community sheet on a small screen.
- The "Coming later" placeholder design and the non-tappable step indicator are Claude's proposals and not confirmed by Renz.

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
- Downloads can hold OLDER files with the same name from earlier sessions (a docs script once ran the old copy and changed nothing). Give every delivered file a prefix that is new for the session (session 37 used `3e1-`, `3e2-`, `h37-`; session 38 used `3e3-`, `3e4-`, `3e5-`, `h38-`; session 39 used `3e6-` to `3e9-` and `h39-`; session 40 used `3e10-`, `3e11-` and `h40-`); next session use a prefix new to it such as `p5a-`, and for scripts pick the newest copy.
- Replacing the route `src\app\communities\[id].tsx` works with `[IO.File]::Copy($source, $route, $true)` and then `Remove-Item -LiteralPath` on the download. `Test-Path $array` prints one line per path.
- I replace whole files instead of patching when I have the full current text (the repo copy may differ only by Prettier formatting). Ask for a file before replacing it if it was not shown in this session.
- The shared `Button` has 8 px corners (the mockup shows about 12); Renz has not objected. Row buttons in the new screens use the same 8 px.
- Reusable pieces: `StateBlock` and `ErrorBlock` and `groupByLetter` from `friends-screen.tsx`; `fetchFriendsOverview`, `searchPeople` and the `Person` type from `friends-list-api.ts`; `PersonItem`, `SectionTitle`, `PeopleGroup` are private to `community-people.tsx`; `loadInviteData` and `loadInviteSets` in `invite-people-api.ts`. The transfer picker (step 4) should reuse the layout of `invite-people-screen.tsx` with the row action "Choose".
- Learned in session 38: (1) the generated types quote their names, so search them with `Select-String -Path src\types\database.types.ts -Pattern '"community_ownership_transfers": \{' -Context 0,9` (the unquoted pattern finds nothing). (2) The `rpc` calls are typed, so `npx tsc --noEmit` fails when an argument name is wrong: an assumed name such as `p_community_id` or `p_accept` is checked by `tsc`, no need to ask for it. If a Select-String for a function's arguments comes back empty, search the bare function name instead. (3) `formatNotificationTime(iso)` in `src\features\notifications\notification-time.ts` is the shared time line. (4) `GradientHeader` exports `HEADER_START`, `HEADER_END` and `HEADER_OVERLAP`. (5) Ionicons has no crown: use `MaterialCommunityIcons` `crown-outline` from `@expo/vector-icons`. (6) The shared `Button` has no variant for a colored surface; the transfer card has a small private `CardButton`. (7) Whole-file replacement worked three times in a row with no Prettier changes.
- Design skills: read them again as `CLAUDE.md` says and tell Renz which were used. In session 39 `frontend-design`, `impeccable`, `design-system`, `brand` and `ui-ux-pro-max` were read, only the opening part of each.
- Learned in session 39: (1) `react-hooks/exhaustive-deps` warns about an UNNECESSARY dependency in `useCallback`: a retry counter that is not read inside the callback must not be in the array. The Edit form reloads the pending transfer with `useFocusEffect` and a pure helper `nextPending(previous, result)`; Retry calls the loader directly. (2) The argument names `p_community_id`, `p_user_id` and `p_leave_after` of `start_ownership_transfer`, and `p_community_id` of `withdraw_ownership_transfer`, passed `tsc`. (3) `Avatar` takes `name`, `path` and `size`; the dialog puts it in a white ring (`rounded-[20px] bg-card p-1`). (4) `ConfirmDialog` is red-action only; the transfer dialog is its own `Modal` component. (5) Replacing four or five files at once with `[IO.File]::Copy($src, $dest, $true)` and then `npx prettier --write` worked; Prettier only reformats the line widths. (6) The picker returns with `router.back()` after a successful Send request; the Edit screen reloads the pending row on focus, so no params are passed. (7) `community-form.tsx` still has an unused `edit` mode branch (Create mode uses the file); remove it in a later small cleanup if Renz wants.
- Design skills in session 40: `frontend-design`, `impeccable` (SKILL, craft-floor, layout, typeset, operate, android, ios), `design-system`, `brand` and `ui-ux-pro-max` (with pro-rules) were read, only the opening part of each. The mockup was drawn with the chat Visualizer (flat colors, because it does not render gradients well); say so when the real header gradient differs.
- Learned in session 40: (1) A notification and the invitation, offer or friendship it belongs to are written in one database transaction, so their `created_at` values are equal; `notifications-api.ts` matches them by community, person and time (60 second window). (2) `respond_to_friend_request` does NOT touch the received notification; declining DELETES the friendship row; `cancel_friend_request` deletes the received notification. (3) `community_invitations` and `community_ownership_transfers` keep history rows with status pending, accepted, declined or withdrawn; `friendships` has only pending and accepted. (4) The Notifications screen keeps an `answered` map (notification id to status) that wins over the loaded state for the life of the screen. (5) `fetchNotifications` also selects `user_id`, which is how the state lookups know who "me" is. (6) The respond functions return `MembershipResult` (use `.ok`); `runFriendAction` returns `ActionResult` with a `message` on failure. (7) Typed `.in()` queries and the shared `Button` in a `flex-1` wrapper passed `tsc` and lint and looked right on Android. (8) Whole-file replacement of three files plus Prettier worked again; Prettier only reformatted line widths.

- Session 42 learned: (1) `GradientHeader` has a `decoration` prop; a full-size absolute view there can repaint the whole header (used by the Cubemeets backdrop), and `large` and `paleBell` are opt-in. (2) `BellButton` takes `pale` (pale circle, navy bell, red badge). (3) Whole-file replacement with `[IO.File]::Copy($src, $dest, $true)` worked for six files in a row. (4) My own scripted edits can drop code between two markers: after a scripted edit, check that every constant is still defined (`tsc` caught it once). (5) Android draws shadows from `elevation` and cannot blur softly; keep it at 1. (6) Prefixes used in session 42: `p5a-` to `p5h-` and `h42-`; next session use a prefix new to it such as `s43-`.

- Session 43 learned: (1) The Cubemeets tab states live in `cubemeets-states.tsx` (`CubemeetsLoading`, `CubemeetsEmpty`, `CubemeetsError`), and `SHELL_STATE` is the preview switch. (2) Renz uses Expo Go on his Android phone as well as the emulator: tell him to change a constant and reload. (3) A handoff file delivered with a session prefix (`h42-handoff-42.md`) landed in `docs/handoffs/` with the prefix and had to be renamed to `handoff-NN.md`: always give the move command that removes the prefix. (4) Renz may generate screen pictures with another AI from a written brief: compare them with the written rules and say where they differ. (5) Prefixes used in session 43: `s43-`; next session use `s44-`.

- Session 44 learned: (1) The `boxShadow` style string blurs on Android as well (React Native 0.76 and newer); `elevation` never blurs. It passed on his phone; `tsc` was not reported for it. (2) `create-header-backdrop.tsx` draws the cubes from three skewed faces and a squashed diamond (no image asset, no SVG library) and sizes the fade from `useSafeAreaInsets`. (3) Guarded one-line edits worked (the Create card now calls `router.push("/create-cubemeet")`). (4) The `Add-Section` docs script (a here-string body, line endings normalized, skipped when the heading exists) worked five times in a row; each decisions section is its own script file. (5) He wants his reference pictures copied closely and tunes by feel; when a request breaks an earlier rule, say so and then do what he asks (he did this three times for screen 02). (6) After the first install the flow was: whole-file replacement with `Move-Item -Force`, `npx prettier --write`, the docs script, `tsc`, `lint`. (7) Design skills read (opening part only): `frontend-design`, `impeccable`, `design-system`, `brand`, `ui-ux-pro-max`. (8) Prefixes used in session 44: `s44-`, `s44b-` to `s44f-` and `h44-`; next session use `s45-`. (9) The handoff file is delivered as `h44-handoff-44.md`: give the move command that removes the prefix.

- Session 45 learned: (1) Renz asked for the short edit form `Edit-One 'old' 'new'`: a PowerShell function (guarded: exactly one match, prints OK or SKIPPED, keeps line endings, UTF-8 without BOM) plus a `$EditTarget` variable that names the file once. It is a saved preference and is in `CLAUDE.md`; he pasted the function into his console. Give it for one-line edits; double a single quote inside the text. (2) He wants a brief for another AI whenever he says "generate a prompt for another ai": function and content only, no layout, "avoid plain, use hierarchy, categories, modern premium iOS style". He then sends the picture: compare it with the written rules and list the differences (session 45 found eight, he accepted most). (3) He asked for the Location screen to be a modal and then said to make the style follow the reference picture, then a plain header: do what he asks and tell him which rule it breaks. (4) My `find` for modals printed nothing because `src\**\*.tsx` does not recurse in PowerShell: use `Get-ChildItem -Recurse -Filter *.tsx | Select-String ...`. The sheet is written on React Native's own `Modal`; no shared sheet component exists. (5) The screen 02 file had `FIELD_BORDER = "#C3CDEE"` while the handoff said `#7C8DB5`: the file wins, check constants in the file. (6) Design skills read (opening part only): `frontend-design`, `impeccable` (with craft floor), `design-system`, `brand`, `ui-ux-pro-max`. (7) Prefixes used in session 45: `s45-` and `h45-`; next session use `s46-`. (8) The handoff file is delivered as `h45-handoff-45.md`: give the move command that removes the prefix.
- Session 46 learned: (1) The phone's locale decides the punctuation of `Intl.DateTimeFormat` output (a comma after the weekday appeared only when the year was shown): build text from `formatToParts` in ONE fixed pattern. (2) Budget widths on a 375 px phone: the card inner width is about 311 px, so a fixed time field of 144 px plus icons and chevrons left about 90 px for the date text and it shrank; a 116 px time field and no chevrons fixed it. (3) Guarded edits: the all-or-nothing `Edit-Many` script (every needle exactly once, otherwise nothing is written, CRLF restored) worked for 8 and 7 edits, but after `npx prettier --write` has touched a file its text may differ from what you saw: for a larger change replace the WHOLE file. (4) `picker-panel.tsx` imports `{ DateTimePicker }` (named) from "@expo/ui/community/datetime-picker"; the default import gave `import/no-named-as-default`. (5) `Edit-One` still works for one-line edits (name the file once with `$EditTarget`). (6) The chat Visualizer mockup uses flat colors; say so when the real header or gradients differ. For a small restyle of a reused pattern a mockup of the changed card only was enough; he approved with one word. (7) He asked "do we need a picture for the community picker?": for a reused pattern no picture is needed, but he still chose to make one with another AI, so always offer a brief (function and content only). (8) Design skills read (opening part only): `frontend-design`, `impeccable`, `design-system`, `brand`, `ui-ux-pro-max`. (9) Prefixes used in session 46: `s46c-` to `s46g-` and `h46-`; next session use `s47-`. (10) The handoff file is delivered as `h46-handoff-46.md`: give the move command that removes the prefix. (11) The docs script `Add-Section` (append a section, skipped when the heading exists, CRLF kept) worked again for both docs files.
- Session 47 learned: (1) The corner radius rule is in `CLAUDE.md` and the decisions file: new screens follow it without being asked, a picture with rounder corners does not win, older screens stay until he asks. (2) A guarded script with an expected COUNT per needle (`Replace` all-or-nothing, for example `rounded-[22px]` three times) worked well for a radii change without seeing the context lines; the earlier `s47-create-spacing.ps1` and `s47b-radii.ps1` came from a previous Claude chat and are not in the repo docs. (3) Whole-file delivery (`s47e-` files, `Move-Item -Force`) worked; Prettier changed only the import line of `community-sheet.tsx`. (4) He pasted two git commands on ONE line (`git statusgit add ...`) and the commit silently did not happen: give EVERY command in its own code block and ask him to confirm the commit with `git log --oneline -3`. (5) `CommunityEmblem` (`src\features\communities\community-emblem.tsx`) takes `name` and `size`, uses `emblemGrid` from `./emblem-grid`, and has 30 percent corners; the Communities list files are `communities-list.tsx`, `community-cover.tsx`, `community-detail.tsx`, `my-communities.tsx`. (6) The `Add-Section` docs script (a here-string, line endings kept, skipped when the heading exists) worked again; `s47g-drop-notes.ps1` shows the all-or-nothing multi-file edit with several needles in `docs\PRD.md` (LF file) and the brief. (7) Design skills were NOT read in session 47 by this chat (the earlier part of the session may have): read the opening part of `frontend-design`, `impeccable`, `design-system`, `brand`, `ui-ux-pro-max` before the next screen and tell Renz which. (8) Prefixes used in session 47: `s47` (earlier chat), `s47c-` to `s47h-` and `h47-`; next session use `s48-`. (9) The handoff file is delivered as `h47-handoff-47.md`: give the move command that removes the prefix. (10) Renz answers tappable questions well and also asks "why" questions: answer them plainly before moving on.

## Pictures come one at a time (owner rule)
This replaces anything above or in `docs/RECOVERY.md` that says to upload or open all pictures.
- Renz does NOT upload pictures at the start, although they are in `docs/design/`. He sends ONE picture at a time, to save tokens. The `scripts/prepare-upload.ps1` upload folder contains every picture, so some may be there anyway: ask for the one you need only if it is NOT in `/mnt/user-data/uploads`, and do not open pictures of screens already built.
- Never ask for several pictures at once.

## Code the next session needs (current repo source at the end of session 47)
The app source is NOT in the upload, so the files the next step changes are here. They are the repo copies after Prettier (the Create screen was unchanged by Prettier). Folder: `src\features\cubemeets\`. Other files they import and that are NOT shown: `create-header-backdrop.tsx` (exports `CREATE_PAGE_BG`, `CreateHeaderBackdrop`), `dates-model.ts` (exports `DEFAULT_DATES`, `formatDatesRow`, `DatesValue`), `dates-sheet.tsx` (`DatesSheet`), `location-sheet.tsx` (`LocationSheet`, `DEFAULT_LOCATION`, `formatLocation`, `LocationValue` with the fields type, venue, address, instructions, platform, link), `@/components/ui/button` (`Button` with `label` and `onPress`), `@/components/ui/gradient-header` (`GradientHeader` with `title`, `paleBell`, `onBack`, `decoration`, and `HEADER_OVERLAP`). Ask for any of them with ONE clipboard command when needed.

### src\features\cubemeets\create-cubemeet-screen.tsx
```tsx
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import {
  CommunitySheet,
  DEFAULT_COMMUNITY,
  formatCommunity,
  type CommunityChoice,
} from "./community-sheet";
import { CREATE_PAGE_BG, CreateHeaderBackdrop } from "./create-header-backdrop";
import { CreateStepIndicator } from "./create-step-indicator";
import { DEFAULT_DATES, formatDatesRow, type DatesValue } from "./dates-model";
import { DatesSheet } from "./dates-sheet";
import {
  DEFAULT_LOCATION,
  LocationSheet,
  formatLocation,
  type LocationValue,
} from "./location-sheet";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const GRAY = "#5B6478";
const ERROR = "#C62828";
// The input boxes copy the reference picture: a pale blue fill. The border is darker than the
// picture's (about 3.4 to 1 on white) so the box stays visible, as the owner's text-field rule
// asks (a visible border, non-text contrast of 3 to 1).
const FIELD_FILL = "#F5F7FF";
const FIELD_BORDER = "#C3CDEE";

// A soft, wide, blurred drop shadow in the header navy, with no outline (owner request, 9 Dec
// 2026). It uses the `boxShadow` style (React Native 0.76 and newer), which blurs on Android too,
// unlike `elevation`. Offset 8, blur 32, 8 percent. To make it fainter, lower the last number.
const CARD_SHADOW = {
  boxShadow: "0px 4px 8px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;

const SHEET_RADIUS = 28;

// Shell placeholders: the PRD gives no limits for the name or the description, so these are NOT
// confirmed (the picture shows 100 and 500). Decide them at the build.
const NAME_MAX = 100;
const TEXT_MAX = 500;

// The muted detail line under the Location value: the address when a venue name is the value,
// "Physical" when the value is only a venue or an address, the meeting link for an online
// Cubemeet. Nothing when there is nothing more to say.
function locationDetail(value: LocationValue): string | null {
  if (value.type === "physical") {
    const venue = value.venue.trim();
    const address = value.address.trim();
    if (venue !== "" && address !== "") return address;
    return venue !== "" || address !== "" ? "Physical" : null;
  }
  if (value.type === "online") {
    const link = value.link.trim();
    return link !== "" ? link : null;
  }
  return null;
}

// A group: a small primary icon and a heading above a white card.
function Group({
  icon,
  title,
  compact = false,
  children,
}: {
  icon: string;
  title: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <View className="mt-6">
      <View className="mb-2 flex-row items-center gap-2">
        <Ionicons name={icon as "create-outline"} size={18} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View
        style={CARD_SHADOW}
        className={compact ? "rounded-2xl bg-card px-4 py-1" : "rounded-2xl bg-card p-4"}
      >
        {children}
      </View>
    </View>
  );
}

// A labelled text box in the style of the reference picture: pale fill, visible border, the
// character counter inside the box for the tall field and under it for the name.
function LabelledInput({
  label,
  value,
  onChangeText,
  max,
  multiline = false,
  error,
  required = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  max: number;
  multiline?: boolean;
  error?: string | null;
  required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const counter = value.length + "/" + max;

  return (
    <View>
      <Text className="mb-1 font-body-medium text-sm text-ink">{label}</Text>
      <View
        style={{
          backgroundColor: FIELD_FILL,
          borderRadius: 10,
          borderCurve: "continuous",
          borderWidth: focused || hasError ? 2 : 1,
          borderColor: hasError ? ERROR : focused ? PRIMARY : FIELD_BORDER,
        }}
      >
        <TextInput
          accessibilityLabel={required ? label + ", required" : label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={max}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          autoCapitalize={multiline ? "sentences" : "words"}
          returnKeyType={multiline ? "default" : "next"}
          className={
            multiline
              ? "min-h-[104px] px-3.5 pb-8 pt-3 font-body text-base text-ink"
              : "h-12 px-3.5 py-0 font-body text-base text-ink"
          }
        />
        {multiline ? (
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute bottom-2 right-3 font-body text-sm text-gray-600"
          >
            {counter}
          </Text>
        ) : null}
      </View>
      {error ? (
        <View className="mt-1.5 flex-row items-start gap-1.5">
          <Ionicons name="alert-circle-outline" size={16} color={ERROR} style={{ marginTop: 2 }} />
          <Text className="flex-1 font-body text-sm text-error">{error}</Text>
        </View>
      ) : null}
      {!multiline ? (
        <Text className="mt-1.5 text-right font-body text-sm text-gray-600">{counter}</Text>
      ) : null}
    </View>
  );
}

// The little calendar tile of a set date: the start month over the start day.
type DateTile = { month: string; day: string };

function dateTileOf(value: DatesValue): DateTile | null {
  const date = value.startDate ?? value.endDate;
  if (!date) return null;
  const noon = Date.UTC(date.y, date.m - 1, date.d, 12);
  return {
    month: new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(noon),
    day: String(date.d),
  };
}

// A tappable row that opens a picker and then shows the chosen value. Three levels: a small gray
// caption (the field name), the value in medium weight (gray while nothing is set), and an
// optional muted detail line. A row with a `tile` shows a calendar tile instead of the icon.
function FormRow({
  icon,
  label,
  value,
  detail,
  isSet = true,
  tile,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  detail?: string | null;
  isSet?: boolean;
  tile?: DateTile | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + value + (detail ? ", " + detail : "")}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-3 py-2 active:opacity-80"
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-12 w-12 items-center justify-center rounded-[11px] bg-primary/10"
      >
        {tile ? (
          <>
            <Text className="font-body-medium text-xs leading-4 text-primary">{tile.month}</Text>
            <Text className="font-heading-extrabold text-xl leading-6 text-primary">
              {tile.day}
            </Text>
          </>
        ) : (
          <Ionicons name={icon as "location-outline"} size={22} color={PRIMARY} />
        )}
      </View>
      <View className="flex-1">
        <Text className="font-body text-sm text-gray-600">{label}</Text>
        <Text
          numberOfLines={1}
          className={
            isSet ? "font-body-medium text-base text-ink" : "font-body text-base text-gray-600"
          }
        >
          {value}
        </Text>
        {detail ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            {detail}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={GRAY} />
    </Pressable>
  );
}

function Divider() {
  return <View className="ml-[60px] h-px bg-ink/10" />;
}

// The cover image row. Choosing a picture is slice 5, so for now it only shows the default image.
// The default image itself is still an open design question: this is a plain placeholder.
function CoverImageBlock() {
  return (
    <View
      accessible
      accessibilityLabel="Cover image, default image. Choosing your own comes later."
      className="mt-3 pb-3"
    >
      <Text className="font-body-medium text-base text-ink">Cover image</Text>
      <LinearGradient
        colors={["#DCE8FF", "#9CC0FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          marginTop: 8,
          height: 96,
          borderRadius: 10,
          borderCurve: "continuous",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="cube-outline" size={44} color={NAVY} />
      </LinearGradient>
      <Text className="mt-2 font-body text-sm text-gray-600">
        Default image. Choosing your own comes later.
      </Text>
    </View>
  );
}

// Screen 02 of Phase 5: Create Cubemeet, Basic Details (picture p5-02, shell with local state and
// NO database). Three groups: Details (name, description), Where and when, Extras (community,
// cover image), then one primary Next. Name is the only required field. Next works with only the
// name filled in. The Location row opens the Location bottom sheet (screen 03), the Dates and
// time zone row opens the Dates and time zone bottom sheet (screen 04) and the Community row
// opens the Community bottom sheet (screen 04b); each then shows the chosen value. The autosave
// chip and the Additional notes field were removed on the owner's request (9 Dec 2026, session
// 44). The rows have three levels (caption, value, detail) and a date tile once dates are set
// (owner approved, 9 Dec 2026, session 46).
export function CreateCubemeetScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationValue>(DEFAULT_LOCATION);
  const [locationOpen, setLocationOpen] = useState(false);
  const [dates, setDates] = useState<DatesValue>(DEFAULT_DATES);
  const [datesOpen, setDatesOpen] = useState(false);
  const [community, setCommunity] = useState<CommunityChoice>(DEFAULT_COMMUNITY);
  const [communityOpen, setCommunityOpen] = useState(false);
  const datesRow = formatDatesRow(dates);
  const locationText = formatLocation(location);
  const communityRow = formatCommunity(community);

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function onNext() {
    if (name.trim() === "") {
      setNameError("Enter a name to continue.");
      return;
    }
    Alert.alert("Events", "This step is not built yet.");
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader
        title="Create Cubemeet"
        paleBell
        onBack={() => router.back()}
        decoration={<CreateHeaderBackdrop />}
      >
        <View className="mt-8">
          <CreateStepIndicator current={0} />
        </View>
      </GradientHeader>

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -(HEADER_OVERLAP + 8),
          backgroundColor: CREATE_PAGE_BG,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2">
          <Group icon="create-outline" title="Details">
            <View className="gap-2">
              <LabelledInput
                label="Cubemeet name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setNameError(null);
                }}
                max={NAME_MAX}
                error={nameError}
                required
              />
              <LabelledInput
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                max={TEXT_MAX}
                multiline
              />
            </View>
          </Group>

          <Group icon="location-outline" title="Where and when" compact>
            <FormRow
              icon="location-outline"
              label="Location"
              value={locationText}
              detail={locationDetail(location)}
              isSet={locationText !== "Not specified"}
              onPress={() => setLocationOpen(true)}
            />
            <Divider />
            <FormRow
              icon="calendar-outline"
              label="Dates and time zone"
              value={datesRow.title}
              detail={datesRow.detail}
              isSet={datesRow.detail !== null}
              tile={dateTileOf(dates)}
              onPress={() => setDatesOpen(true)}
            />
          </Group>

          <Group icon="sparkles-outline" title="Extras" compact>
            <FormRow
              icon="people-outline"
              label="Community"
              value={communityRow.value}
              detail={communityRow.detail}
              onPress={() => setCommunityOpen(true)}
            />
            <Divider />
            <CoverImageBlock />
          </Group>
        </View>
      </ScrollView>

      <View
        className="px-4 pt-3"
        style={{
          backgroundColor: CREATE_PAGE_BG,
          paddingBottom: Math.max(insets.bottom, 12) + 4,
        }}
      >
        <View className="w-full max-w-[420px] self-center">
          <Button label="Next" onPress={onNext} />
        </View>
      </View>

      <LocationSheet
        visible={locationOpen}
        initial={location}
        onClose={() => setLocationOpen(false)}
        onConfirm={(value) => {
          setLocation(value);
          setLocationOpen(false);
        }}
      />

      <DatesSheet
        visible={datesOpen}
        initial={dates}
        onClose={() => setDatesOpen(false)}
        onConfirm={(value) => {
          setDates(value);
          setDatesOpen(false);
        }}
      />

      <CommunitySheet
        visible={communityOpen}
        initial={community}
        onClose={() => setCommunityOpen(false)}
        onConfirm={(choice) => {
          setCommunity(choice);
          setCommunityOpen(false);
        }}
      />
    </View>
  );
}
```

### src\features\cubemeets\create-step-indicator.tsx
```tsx
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
// Dimmed steps: gray text about 5.7 to 1 on the pale part of the header, a pale blue outline.
const DIM_TEXT = "#475066";
const DIM_BORDER = "#C3D2F5";

const CIRCLE = 32;

// The four creation steps of the PRD. Events and Rounds are built in Phase 7, so in Phase 5 they
// are "later" placeholders. The indicator is not tappable: the flow moves with Next and Back only
// (Claude's design choice, session 43, not yet confirmed by the owner).
export const CREATE_STEPS = [
  { key: "details", label: "Basic details", later: false },
  { key: "events", label: "Events", later: true },
  { key: "rounds", label: "Rounds", later: true },
  { key: "review", label: "Review", later: false },
] as const;

// `current` is the index of the active step, 0 to 3.
export function CreateStepIndicator({ current }: { current: number }) {
  const step = CREATE_STEPS[current];
  const spoken = "Step " + (current + 1) + " of " + CREATE_STEPS.length + ", " + step.label;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={spoken}
      accessibilityValue={{ min: 1, max: CREATE_STEPS.length, now: current + 1 }}
      className="flex-row"
    >
      {CREATE_STEPS.map((item, index) => {
        const isActive = index === current;
        const isDone = index < current;
        const isLast = index === CREATE_STEPS.length - 1;
        return (
          <View key={item.key} className="flex-1 items-center">
            {!isLast ? (
              <View
                style={{
                  position: "absolute",
                  top: CIRCLE / 2 - 1,
                  left: "50%",
                  right: "-50%",
                  marginLeft: CIRCLE / 2 + 6,
                  marginRight: CIRCLE / 2 + 6,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: isDone ? PRIMARY : DIM_BORDER,
                }}
              />
            ) : null}
            <View
              style={{
                width: CIRCLE,
                height: CIRCLE,
                borderRadius: CIRCLE / 2,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isActive || isDone ? PRIMARY : "#FFFFFF",
                borderWidth: isActive || isDone ? 0 : 1.5,
                borderColor: DIM_BORDER,
              }}
            >
              {isDone ? (
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              ) : (
                <Text
                  className="font-body-semibold text-sm"
                  style={{ color: isActive ? "#FFFFFF" : DIM_TEXT }}
                >
                  {index + 1}
                </Text>
              )}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className={
                isActive ? "mt-1.5 font-body-semibold text-sm" : "mt-1.5 font-body text-sm"
              }
              style={{ color: isActive ? NAVY : DIM_TEXT }}
            >
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
```

### src\app\create-cubemeet.tsx
```tsx
import { CreateCubemeetScreen } from "@/features/cubemeets/create-cubemeet-screen";

export default function CreateCubemeetRoute() {
  return <CreateCubemeetScreen />;
}
```

### src\features\cubemeets\community-sheet.tsx
```tsx
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CommunityEmblem } from "@/features/communities/community-emblem";

import { CREATE_PAGE_BG } from "./create-header-backdrop";

// Plain color strings (icons and styles need them). Same family as the other Create sheets.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK_BLUE = "#0B1F66";
const TRACK_FILL = "#E3EAFB";
const TAG_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";
// The unselected radio ring: about 3.4 to 1 on white, so the mark is visible without color alone
// (the selected one also carries a check).
const RING = "#7C8DB5";
const CARD_SHADOW = {
  boxShadow: "0px 6px 16px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;
// Corner scale, owner rule 9 Dec 2026: sheet 28, cards 16, nested shapes 10, tiles 12.
const SHEET_RADIUS = 28;

export type CommunityRole = "Owner" | "Member";

export type SampleCommunity = {
  id: string;
  name: string;
  members: number;
  role: CommunityRole;
};

// Shell only, NO database: fixed sample communities. Make this list empty to see the "No
// communities yet" state. Delete at the build and read the person's real memberships instead.
// Which communities may be offered (all memberships or only where the person may organize) is
// still open (decisions file, Community picker, point 6).
export const SAMPLE_COMMUNITIES: SampleCommunity[] = [
  { id: "manila-cubers", name: "Manila Cubers", members: 128, role: "Owner" },
  { id: "cube-club-ph", name: "Cube Club PH", members: 64, role: "Member" },
  { id: "makati-speedcubing", name: "Makati Speedcubing", members: 212, role: "Member" },
  { id: "laguna-cubing-circle", name: "Laguna Cubing Circle", members: 37, role: "Member" },
];

// The choice: null means Independent (the default), otherwise the id of a community.
export type CommunityChoice = string | null;
export const DEFAULT_COMMUNITY: CommunityChoice = null;

// What the Community row on Create Cubemeet shows: the value and a detail line.
export function formatCommunity(choice: CommunityChoice): { value: string; detail: string } {
  const found = choice === null ? undefined : SAMPLE_COMMUNITIES.find((c) => c.id === choice);
  if (!found) return { value: "Independent", detail: "Not part of any community" };
  return { value: found.name, detail: found.role };
}

function memberText(count: number): string {
  return count === 1 ? "1 member" : count + " members";
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-6 w-6 items-center justify-center rounded-full"
      style={{
        borderWidth: 2,
        borderColor: selected ? PRIMARY : RING,
        backgroundColor: selected ? PRIMARY : "transparent",
      }}
    >
      {selected ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
    </View>
  );
}

// One single-choice row: the mark, optional leading emblem, the text, optional role tag. The
// selected row is tinted and its mark is filled with a check (not color alone).
function ChoiceRow({
  selected,
  label,
  accessibilityLabel,
  onPress,
  leading,
  children,
  tag,
}: {
  selected: boolean;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  leading?: ReactNode;
  children: ReactNode;
  tag?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-80"
      style={{ backgroundColor: selected ? TRACK_FILL : undefined }}
    >
      <RadioMark selected={selected} />
      {leading}
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {label}
        </Text>
        {children}
      </View>
      {tag ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="rounded-full px-2.5 py-1"
          style={{ backgroundColor: TAG_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
        >
          <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
            {tag}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Screen 04b of Phase 5: Community, as a modal bottom sheet over Create Cubemeet (owner picture
// p5-04b, 9 Dec 2026, session 47). Single choice: "Independent" first and the default, then the
// person's communities. The sheet keeps the choice when closed; only "Confirm community" hands it
// to the Community row. No search (working choice, not confirmed). Shell: local state only.
export function CommunitySheet({
  visible,
  initial,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: CommunityChoice;
  onClose: () => void;
  onConfirm: (choice: CommunityChoice) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [choice, setChoice] = useState<CommunityChoice>(initial);
  const communities = SAMPLE_COMMUNITIES;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close community"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-1">
              <Text
                accessibilityRole="header"
                className="font-heading-extrabold text-[22px] text-ink"
              >
                Community
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </Pressable>
            </View>
            <Text className="px-4 pb-3 font-body text-sm text-gray-600">
              Choose where this Cubemeet belongs. You can change it later.
            </Text>

            <ScrollView
              style={{ maxHeight: height * 0.6 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
            >
              <View accessibilityRole="radiogroup">
                <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                  <ChoiceRow
                    selected={choice === null}
                    label="Independent"
                    accessibilityLabel="Independent, not part of any community"
                    onPress={() => setChoice(null)}
                  >
                    <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                      Not part of any community.
                    </Text>
                  </ChoiceRow>
                </View>

                {communities.length > 0 ? (
                  <>
                    <View className="mb-2 mt-5 flex-row items-center gap-2 px-1">
                      <Text
                        accessibilityRole="header"
                        className="font-heading-extrabold text-lg text-ink"
                      >
                        Your communities
                      </Text>
                      <View className="rounded-full bg-primary/10 px-2 py-0.5">
                        <Text className="font-body-medium text-sm" style={{ color: NAVY }}>
                          {communities.length}
                        </Text>
                      </View>
                    </View>
                    <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                      {communities.map((community, index) => (
                        <View key={community.id}>
                          {index > 0 ? <View className="ml-[52px] h-px bg-ink/10" /> : null}
                          <ChoiceRow
                            selected={choice === community.id}
                            label={community.name}
                            accessibilityLabel={
                              community.name +
                              ", " +
                              community.role +
                              ", " +
                              memberText(community.members)
                            }
                            onPress={() => setChoice(community.id)}
                            leading={<CommunityEmblem name={community.name} size={44} />}
                            tag={community.role}
                          >
                            <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                              {memberText(community.members)}
                            </Text>
                          </ChoiceRow>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View
                    style={CARD_SHADOW}
                    className="mt-5 items-center rounded-2xl bg-card px-4 py-6"
                  >
                    <View
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      className="h-14 w-14 items-center justify-center rounded-xl bg-primary/10"
                    >
                      <MaterialCommunityIcons name="account-group-outline" size={30} color={NAVY} />
                    </View>
                    <Text
                      accessibilityRole="header"
                      className="mt-3 font-heading-extrabold text-lg"
                      style={{ color: INK_BLUE }}
                    >
                      No communities yet
                    </Text>
                    <Text className="mt-1 text-center font-body text-sm text-gray-600">
                      Join or create a community and it will show up here. This Cubemeet will be
                      independent.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <View className="px-4 pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm community"
                onPress={() => onConfirm(choice)}
                style={{ borderRadius: 999, overflow: "hidden" }}
                className="active:opacity-90"
              >
                <LinearGradient
                  colors={[NAVY, "#2F5FE0"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ minHeight: 52, alignItems: "center", justifyContent: "center" }}
                >
                  <Text className="font-body-medium text-base" style={{ color: "#FFFFFF" }}>
                    Confirm community
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
```
(After Prettier the long `react-native` import line in this file is wrapped over several lines; nothing else differs.)
