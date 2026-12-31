# Decisions and open items (ACTIVE, updated 27 Dec 2026 for the final design)

Current rules only, by topic. Full history is in `docs/archive/` (read it only when a decision is not here). When a rule changes, EDIT the line. A finished slice gets at most 5 lines in section 9. Keep this file under 28 KB.

**NEW** marks a rule that came with the final design (owner, 27 Dec 2026) and is NOT in the code yet: build towards it. The rest of the line is what the code does today. When it is built, delete the mark and the old half. Screen numbers like 4.10 are the ones in Figma and `docs/SCREENS.md`; D1 to D18 are its database list.

## 1. Stack and architecture (approved)
- Restart; Expo SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase (Singapore). Not SDK 58, NativeWind v5 or Tailwind 4.
- Direct Supabase access, RLS everywhere (enable manually in every migration), RPC for atomic operations. No custom API, worker, Next.js, monorepo or paid hosting.
- Scrambles: generated on the phone with cubing.js, or tapped or pasted (TNoodle output works); TNoodle is not bundled; no separate service.
- Baseline security: new public tables start with no anon or authenticated privileges; every table follows `docs/ARCHITECTURE.md` (RLS, explicit grants, per-operation policies, pgTAP tests). `service_role` defaults unchanged; the app never uses the service-role key.
- Generated types `src/types/database.types.ts` are ignored by Prettier and regenerated after each schema change. Writes go through `security definer` functions (fixed `search_path`, execute for `authenticated` only); tables have no client insert/update policies.
- Navigation: four tabs, Home (`/`), Cubemeets (`/cubemeets`), Communities, Profile, in a floating pill with icons only, on the web too, content in one column of up to 640. Tapping the open tab goes to the top. The other tabs load quietly after Home; a tab reads again only after 30 seconds, a failed read or a change (`src/lib/changes.ts`). Visitors browse signed out; auth screens are a route group `(auth)`. A signed-out person meets the first screen `/welcome` (1.1); "Look around" opens Home until the app starts again.

## 2. Design system
- "Arena" replaces "Scoreboard": a cobalt stage with the cube and a white sheet, light mode only. All 224 screens are in Figma on the pages named "Final"; look, sizes, words, routes and rules per screen are in `docs/SCREENS.md`. Every screen is in the code (R1 to R11).
- Fonts Red Hat Display and Figtree, never a third. Red Hat Display 800 and 900 are our own corrected copies in `assets/fonts` (its even-width "9" was too wide). Logo "Hand in hand", cleaned up; app icon and splash on cobalt.
- Tagline "From cube to community.". Orange `#FF7A33` only for live or waiting for you; a crown only for a community record; red only for DNF, errors and dangerous rows.
- Today, until a screen is rebuilt: the six old text sizes and old corners (`tailwind.config.js`), white `AppHeader`, status chips, cover cards.
- Unnamed Cubemeet or draft is "Untitled Cubemeet" everywhere. Tabular numerals for times. Character counters sit UNDER their box, right-aligned.
- Form errors use the separate `error` token (same value as DNF red) with icon and message. `TextField invalid` (red border, no message) only when another element explains the error.

## 3. Auth and accounts (built, verified on Android)
- Sign-up: username 3 to 20 (a-z, 0-9, underscore, lowercased), display name 1 to 40, password 8+ with upper, lower, digit (`PASSWORD_RULES` in `sign-up-api.ts` is the single source). Live username check via `username_available` after a 400 ms pause (never lists names). Terms and Privacy checkbox required. Asked one at a time on a badge (1.2 to 1.5); the username starts empty and is never filled in from the display name.
- Email confirmation and password reset use a one-time 6-digit CODE (not a link): `verifyOtp`; hosted OTP length 6, expiry 3600 s; `OTP_LENGTH` must match. Resend cooldown 60 s.
- Login: Edge Function `login` (verify_jwt false), one generic 401 for unknown username, unknown email and wrong password, minimum failure delay 500 ms, 429 for rate limit; returns `email` in its 403 `email_not_confirmed` answer so the app resends a code and asks for it (1.5). Per-IP limits via forwarded IP.
- Enumeration safety: the sign-up and forgot flows show the same screen for everyone; Edge Function `account-email` (kinds `signup_existing`, `forgot_username`; port 465; cooldown one mail per address and kind per hour tracked by SHA-256 hash in `account_email_sends`) sends the owner mail or the username. Deployed with `--no-verify-jwt`. Forgot password and forgot username share one step with a switch (1.9); going Back there and asking again sends a new reset code.
- SMTP: Gmail through the dedicated account `cubemeet.app.official@gmail.com` (no domain yet). Email confirmation is ON on hosted. Local and hosted email templates must stay in step.
- Session storage: AES-256 (aes-js 3.1.2, CTR) in AsyncStorage with the key in `expo-secure-store`; `src/lib/auth-storage.native.ts` (native) and `auth-storage.ts` (web). An undecryptable session is deleted. Review any change to this code carefully.
- Log out is in Settings (this device scope). No "Sign out other devices" (owner, 30 Dec 2026): a password reset signs the others out (Auth does it itself); one may work until its access token expires.
- Deferred by owner (handoff 15): the `password_changed` email is NOT enabled. Conflicts with PRD section 15: revisit before release.
- Legal screens `/legal/terms` and `/legal/privacy` are approved by the owner (30 Dec 2026; no lawyer has read them), one shared `LEGAL_VERSION` (currently `2026-12-30`) accepted at sign-up, checked against the built app on 30 Dec 2026. The app cannot ask for a new acceptance; the texts promise to tell people in the app or by email. Update them with every feature that keeps or shows new data.
- `profiles`: id = Auth user id, no foreign key to the auth users table (the row outlives the Auth user), nullable lowercase username, display name, bio up to 300, `avatar_path`, `created_at`, `deleted_at`, accepted terms version and time. Visible only to signed-in users and only when `deleted_at is null`; created by a privileged function at sign-up.

## 4. Profile pictures (built, verified Android and web)
- Public `avatars` bucket, 1 MB, `image/jpeg` only, random file name `<own id>/<uuid>.jpg`, `cacheControl` 60 s; storage policies insert, select, delete for the caller's own folder; `avatar_path` updatable by column grant plus check constraint `profiles_avatar_path_valid`.
- App: photo library only (no camera), system square crop, 512 by 512 JPEG, quality 0.8. Order: upload new file, update `avatar_path`, delete old file (best effort). A deleted file's exact URL can keep answering for a while (CDN), harmless because every upload has a new name.
- `storage.objects` cannot be deleted by SQL (protect trigger): use the Storage API. Size and MIME limits are enforced by the Storage API, not Postgres.

## 5. Account deletion (built, Android verified)
- Blocked while the person owns a community or created an unconcluded Cubemeet (they must hand over or delete first). Confirmation: password again, then one final warning screen.
- Anonymize in place (username cleared, name "Deleted User", bio and avatar cleared, avatar file removed, `deleted_at` set), then delete the Auth user. Removed: friendships and requests, notifications, drafts, memberships (non-owner), organizer roles and registrations in unconcluded Cubemeets. Kept as "Deleted User": results, solves, rankings, records, Activity History, announcements, roles in concluded Cubemeets. No grace period, no undo, no export.
- Server: Edge Function `delete-account` (needs the secret key) calling SQL functions; MUST call `release_user_communities` AND `release_user_social` and remove the avatar file via the Storage API with the service role. Screen at `/delete-account`, row in Settings below Log out (red). Each later phase adds its own deletion rule. pgTAP tests plus a hosted script test.
- Built rules: concluded Cubemeets are left untouched; in all others the person's registration, solves, advancement overrides and organizer role are removed. Blocked by owning a community or having created an Upcoming or Ongoing Cubemeet; drafts are deleted. Every later table must extend `delete_account_data`.
- Delete account is the last row of Settings and the only red one.

## 6. Communities (Phase 3, built, Android verified)
- Names unique ignoring case, 3 to 50 chars, letters in any language, digits, spaces and `. , ' & - _ !`; description up to 300. Membership `open`, `approval` or `private` (whoever has the link joins at once); switching to open makes all pending requests members, switching to private keeps them waiting. The owner also has a `community_members` row; owner identified by `communities.owner_id`.
- Any signed-in user can see members and pending requests (names only; only the owner gets the buttons). All writes via RPC (`create_community`, `update_community`, `join_community`, `respond_to_join_request`, leave, remove, delete). Errors arrive as SQLSTATE P0001 with the code as message (e.g. `not_owner`, `name_taken`, `already_member`, `owner_cannot_leave`): map them in the app. Locks prevent a join slipping in during a switch to open.
- Communities list ordered by name; member rows open the person's profile.

## 7. Friends and notifications (Phase 4, built)
- Friend requests: only cap is 100 pending outgoing (`too_many_pending`). Declining DELETES the friendship row. Notifications are created inside the functions (no triggers). RPCs `send_friend_request`, `respond_to_friend_request`, `cancel_friend_request`, `remove_friend`, `search_users`. Error codes include `incoming_request_exists` (app shows Accept).
- Asking or inviting again right after a decline is allowed and notifies each time (owner).
- Hosted API max rows: believed 1000; the Friends screen relies on it. Test data in pgTAP uses unique tokens (`bobzq_t`).

## 8. Slice 3e invitations and ownership transfer (built)
- Owner invites friends first, search for anyone. Inviting someone with a pending join request is blocked (approve it instead). Cap 100 pending invitations per community; one pending invitation per person and community; one pending transfer per community.
- Transfer to any registered user; owner chooses `leave_after` (stay as member is preselected). Only the recipient is notified. Invitations and transfers never expire and can be withdrawn (invitations on the members page, which asks first); history rows are kept with a status. Becoming a member by any path closes the pending invitation as `accepted`; a join request alone does not.
- Notifications: Waiting for you (answers in the row), Today, Earlier; pale blue is unread; no delete per row, Clear all at the end.
- Phone notifications (Android app): event ended, started, new public Cubemeet and invitations (these two at most 4 a day). One switch, off at first.
- Cubemeet invitations (D21): organizers invite to the Cubemeet or one event. Also when registration is closed or the Cubemeet is private, not when it is full. An invitation closes when the person joins, the event ends or the Cubemeet finishes. At most 100 open.

## 9. Cubemeets (Phases 5 to 9). Current rules only; code is the source for wording, files and error codes

Conventions for every slice: writes only through `security definer` functions (no client insert/update policies); reads follow the Cubemeet's read rule (draft only its creator, published any signed-in user; visitors too, through two functions of their own, but never people, numbers, organizers, times or the meeting link); the app maps error codes (`cubemeet_not_found`, `invalid_status`, `not_signed_in`, ...). Every new table that hangs off a Cubemeet, event or participant needs the delete paths extended (registrations, round entries, solves). There is no Activity History table.

### 9.1 Core (screens 01 to 14, built)
- ONE table `cubemeets`, `status` draft, upcoming, ongoing, concluded (never derived from dates; people read "live" and "finished", never "ongoing" or "concluded"). A draft keeps its id when published; publishing needs only a name; only a draft may be unnamed; `draft_step` (0 to 2) stores where to resume.
- Limits (check constraints): name 100, description 500, venue 100, address 200, finding instructions 500, platform 50, meeting link 300 (https). Location kinds physical, online, none ("Not specified"). Dates: typed parts (start/end date and time, each optional, in the chosen IANA zone) plus derived `starts_at`/`ends_at` UTC when a date and time both exist.
- Community: none = Independent. Only the community OWNER may attach one. Deleting a community deletes its Cubemeets, except finished ones: they stay and become independent.
- Create flow `src/app/create-cubemeet.tsx`: steps Details, Events, Review. Events are saved together by `save_cubemeet_plan`; each round also has who advances and 0 to 5 spares (2, not shown while making it); Create then generates all scrambles, phone only, skippable, and opens the Cubemeet page. NO autosave: a draft is saved only by "Save draft" (Review or the Leave dialog). `?id=<draft>` resumes at the saved step. Drafts live only on Your drafts; delete is there (one confirmation, no undo). Date, place, community and rounds each open in a sheet; the review is what people will see.
- Edit: an Upcoming or Ongoing Cubemeet (creator and organizers; an organizer cannot change the community); details only; "Discard changes?" on leaving with edits; others see "Can't edit this Cubemeet".
- Start (Upcoming to Ongoing; creator and organizers; starts no round), Finish (`conclude_cubemeet`, permanent; creator), Delete (any published status, creator; deletes the row and cascades). Deleting always asks for the name (5.7).
- Cubemeet page `/cubemeet?id=`: actions are visible, never in a menu; `cubemeet-access.ts` is the only place that decides who sees what. Live, the events, rounds and list are the page (4.1 to 4.9). Before it starts "Count me in" (3.9), for organizers "Start Cubemeet" (5.1) and a small "Count me in" beside Going; finished, the winners (3.17), and a winner opens that event's rounds, read only. The gear opens Manage (`/cubemeet-manage?id=`, 5.3), the pencil there edits. Dates are built from parts in one fixed pattern.
- Cubemeets list `list_cubemeets(status, search, limit, offset, mine, community)` (caller's rights), Load more 20; a community page lists its own. Order: live, then upcoming soonest first, then finished newest first; undated last. A switch Coming up, Mine, Finished. Search is a page of its own over all of them, by name, venue and address. Event icons: `@cubing/icons` font converted to TTF (`CubingIcons`, codes hard-coded in `event-icon.tsx`).
- Home, "Your cube" (page 2 of SCREENS.md): the stage shows the one Cubemeet that matters now, by a fixed order, and changes only when you come back or pull; the cube carries its people. "Lately" is written by the app from records, podiums and friends going; no posts, likes or comments (D10).
- Kinds: **Competitive** (times count for records) or **Casual** (they don't; still in the history), fixed at the start.
- **Private** (Cubemeet or community): only for its people and whoever opened its link. Others see its name on profiles, never its place, and nothing in lists, search or Home. A private community makes its Cubemeets private. Without the link: a page with name, date and who to ask (signed out: Not available). Going public asks first. The lock means only private.
- Links and QR codes: everyone shares a public one, only organizers or the owner a private one (secret code). "New link" ends the old one; who joined stays. They open the web version, `cubemeet.expo.app` (`src/lib/site.ts`). Chat apps show the icon, never the name.

### 9.2 Organizers and ownership transfer
- Table `cubemeet_organizers`; the creator also has a row (never removable; Creator tag from `created_by`). Only the creator appoints and removes (any registered user, no acceptance, max 50 incl. creator); only the appointed person is notified (`organizer_appointed`); removal notifies nobody. Organizers may edit, start and manage registration, events, rounds and results; conclude and delete are creator only.
- Transfer ownership: creator of an Upcoming or Ongoing Cubemeet offers it to any registered user (not themselves); one pending offer, never expires, can be withdrawn; creator stays until acceptance; on accept the new creator gets an organizer row and the old creator stays organizer; concluding cancels a pending offer. Offers are accept or decline from the notification row. Open: what happens to the community link when the new creator does not own that community; offers at account deletion must be cancelled (section 5).

### 9.3 Registration (Phase 6, built)
- Joining is automatic ("Count me in", never "Register"); state decided on the server in order: concluded, closed by hand, full, deadline passed (not when reopened by hand), open. Columns `registration_capacity`, `registration_deadline`, `registration_override` (empty, closed, open); a manual reopen ignores a passed deadline but capacity still applies. Withdrawing or removal deletes the row (joining again starts clean) and deletes the person's event registrations, assignments and solves.
- Participants screen `/cubemeet-participants?id=`: alphabetical, search, Load more, Creator or Organizer tag; creator and organizers remove plain participants; only the creator removes an organizer's registration; the creator is never removable; only the removed person is notified.
- Registration settings `/cubemeet-registration-settings?id=` (creator and organizers; limit, deadline, Open or Closed switch); a deadline change notifies the participants; lowering the limit removes nobody.

### 9.4 Events and rounds (Phase 7, built)
- `event_catalog` (17 WCA events plus FTO; Clock inactive from July 2027, needs a migration; inactive events can only be removed). Codes are WCA ids (`333`, `222`, `444`, `555`, `666`, `777`, `333bf`, `333fm`, `333oh`, `clock`, `minx`, `pyram`, `skewb`, `sq1`, `fto`, `444bf`, `555bf`, `333mbf`). Added and removed by the creator and organizers of an Upcoming or Ongoing Cubemeet; removing deletes that event's rounds, registrations and solves and notifies only people registered for it.
- Rounds `cubemeet_rounds`: formats `bo1`, `bo2`, `bo3`, `bo5`, `mo3`, `ao5` (Ao5 preselected; 3x3 BLD needs Bo5, 4x4 and 5x5 BLD Bo3). A round starts only in an ONGOING Cubemeet and after the round before it is Completed (`20261226120000`); only the LAST round can be removed; adding or removing one notifies nobody.
- Round status. Round 1 is started by hand (4.1). A round finishes BY ITSELF with its last time, never with nobody in it; deleting or resetting a time makes it live again if the next round has not started, else that average is blank. Starting the next round is one step and closes this one if someone was not done (`start_next_round`); a start can be undone until the round has a time (`undo_round_start`), and the round remembers it (`start_undone`). "Start Final" (or the next round) opens the ticked list first (4.10); after an undo the next start asks "Keep old" or "Use new" for the first scramble, a spare or one the phone makes (4.16). A locked round opens with the reason and no button. An event with one round calls it "Final". "Finish Final" by hand only when someone is not done (4.8).
- Event registration: picked while joining (picking none is allowed); a full Cubemeet still lets people in it change events, a manual close or passed deadline does not; dropping an event notifies creator and organizers; organizers can remove a person from single events (`remove_participant_event`; only that person is notified). Round 1 holds everyone in the event, latecomers too (D20). A finished Round 1 opens again if the next round has not started; else the latecomer solves in the finished round, and Keep, Swap or Add appears after their last time.
- End of an event. It ends by itself with its last round and tells the people in it once; adding a round, or a latecomer in a one-round event, opens it again without a message. Until the Cubemeet is finished organizers can change everything in it: format, who goes on, people, scrambles, last round (owner, 28 Dec). It then shows the winners; no End Event or reopen buttons.

### 9.5 Results (Phase 8, built; PRD 8, 9, 10)
- Results are COMPUTED ON READ from solves (`list_round_results`), never stored. Solves: None, +2, DNF penalties (+2 adds 200 cs; inspection 15 s or more is +2, 17 s or more DNF); singles at or over 10 minutes use whole seconds; averages and means are ROUNDED (not truncated) to hundredths (owner: follow the WCA); Best of X ranks by best single; Mean of 3 and Ao5 by result then best single; DNF result ranks last; competition ranking 1, 2, 2, 4; an incomplete result has a blank average and no rank; only time-based events (333fm and 333mbf entry waits); Head to Head not supported.
- Round 1 fills itself (9.4); "Remove from 3x3" there takes the person out of the event with all their solves. Later rounds are filled by advancement, or by hand once started; removing someone deletes their solves in that round.
- Rights: anyone in the Cubemeet may enter, fix and delete times of ANYONE in the round; NOBODY on an Upcoming round or Cubemeet; only organizers mark DNS, redo, reset or remove. They keep it until the Cubemeet is finished, also after the event ended (owner, 27 Dec). NO notifications for entries, round membership, corrections or resets.
- Live updates through Realtime. Own number pad (keys 1 2 3 4 give 12.34, 1 2 3 4 5 give 1:23.45; the period and colon still work). Reset person and round (`reset_person_solves`, `reset_round_solves`); a format change with solves asks first. Timer: hold 300 ms, tap to stop, stopping saves at once, 17 s of inspection saves a DNF, `expo-keep-awake`; Stackmat deferred. Tapping a person is the only way in; personal and community records are marked on the time (4.2). `list_round_records` gives the marks: better than all finished Cubemeets and the earlier rounds here; an equal time or a first result ever gets none; both at once shows only the crown. Winners are the top 3 of the last round, ties share.
- Phase 10 (Activity History, disputes, Flag Solve, solve history) is deferred (owner, 22 Dec 2026); do not build it.

### 9.6 Advancement (Phase 9)
- Rule per round (All default, Top N, Top %). Only DNF or DNS never advances; incomplete results count (anyone with a successful solve is placed in the live standing order); Top % rounds down, at least 1; ties at the cutoff all advance; WCA 25 percent minimum not enforced. Manual inclusions and exclusions are stored apart. One `advanced_to_round` notification per newly advanced person ("You advanced to Round N", `notifications.round_number`); none for rule changes.
- Until a round is Completed everyone with a successful solve is numbered, ordered by most solves, then better average, then better single; a Completed round with a next round keeps that order, a final round uses official results.
- `start_next_round` wants a FIXED number of places, a tie adds one; with "All" people may be left out, at least one goes on (owner, 28 Dec). After a changed result `list_advancement_changes` says who should come in and go out; `keep_advancement` is Keep, `confirm_advancement` with the new list is Swap. The list opens when the next round is started, ticked by the rule; taking someone out turns Start off until someone else is ticked (4.11), not with "All"; the card with Keep or Swap warns when it deletes times (4.17, 4.18).

### 9.7 Switch account (built, Android and iOS only)
Saved accounts (any number), on the stage of Settings (9.1) and at log-in (1.11); switching closes open screens and lands on Profile; an expired one asks to log in or to be removed from the phone; log out removes only the current account; passwords never stored, one encrypted slot per account; a saved session is tested on a temporary client first.

### 9.8 Scrambles (Phase 11)
- Everyone in a round solves the same set. Organizers paste one list per round: first lines fill the attempts, the rest are that round's spares. One bad or already used line rejects the whole paste (basic per-event character check only). A used scramble is never reused, even after deletion.
- Scrambles are entered by a move pad or pasted (Clock and Square-1: paste only). Saved in one letter case (w, x y z and all of Pyraminx keep theirs).
- Generate button: cubing.js random-state (not the official WCA program), attempts plus the round's planned spares (default 2), then one at a time; 2D pictures for all puzzles; phone only. The app holds its own copy of cubing.js 0.66.1 in `src/features/cubemeets/cubing` (change the version only in `scripts/build-cubing.mjs` and run it).
- NOBODY, organizers included, sees a scramble before its round starts: organizers see how many there are (owner, 26 Dec; 5.18 shows the scrambles of a started round). Attempts go in order (owner, 30 Dec): the next opens after a time, DNF or DNS, for organizers too; saved ones can always be changed. Anyone in the Cubemeet sees a person's solved scrambles and their next one, without a cover; a finished round shows all. Spares stay hidden from participants. Rounds without scrambles still work.
- An attempt's scramble can be swapped for a spare until anyone has a time on it (the old one is retired). A one-person redo uses a spare for that person only, on an attempt without a time. No replacement notification.

### 9.9 Records and statistics (Phase 12)
- No post-conclusion corrections for now; approved statistics only; anyone who competed in a community's concluded Cubemeets can hold its record.
- Computed on read from concluded Cubemeets; Ao5 and Mo3 both count as average; events means different WCA events; solves means counted successful times; an equal community record stays with the earlier one, ties in one round are shared.
- Community records: the app shows them to members only (not a database rule); the page shows three, `/community-records` all, with a switch Single and Average (7.9); a row opens the Cubemeet. Profiles: the same switch, results with the place in every round (`list_profile_results`), finished Cubemeets; no totals.

### 9.10 Help and feedback (Phase 13, PRD 16.1 and 16.2)
- The Help screen is postponed (PRD section 21).
- Feedback: database built (`submit_feedback`, reference `FB-000001`); category, title (100), description (2000), optional extra details (1000), up to 3 JPEG screenshots on any category, private bucket `feedback`, path `<user id>/<random lowercase name>.jpg`, 2 MB each; 10 submissions per 24 hours. Read in the Supabase dashboard only. Account deletion keeps the text and removes the screenshots.
- Feedback screen (`/feedback`): kind, title, what happened, screenshots (not cropped, long side 1600 px, uploaded on Send), then a page with the number. No extra details field; the database column stays, empty.

## 10. Open items (do not invent answers)
1. Post-conclusion result correction policy: not built (9.9); propose a narrow process first
2. Detailed statistics: not built (9.9)
3. Keep `licenses-content.ts` up to date with packages, fonts, cubing.js
4. WCA verification: calculation and inspection rules checked against the April 2026 regulations; Head to Head and the 4-pad StackMat rule (from 2 Jan 2027) are not handled
5. Event-specific scramble support
7. Permission edge cases (creator, organizer, participant, non-participant)
9. Orange `#C2570C` is 4.2:1 on `surface`: use on white or as a badge fill with white text
13. `terms_version` has no allow-list
15. Before release: buy a domain and move email to a verified sender (Gmail SMTP caps about 500 a day)
- Also open: community link of a transferred Cubemeet.

## 11. Deferred features (do not implement)
Discussion boards; participant chat; activity feeds with posts, likes or comments ("Lately" on Home is in); Google sign-in; dark mode; more languages; announcement images; custom events; advanced analytics and discovery filters; account deactivation; galleries; QR customization, scanner or download; advanced image editing; Stackmat integration; custom solve formats; security notification emails and sign-out of other sessions after a reset (PRD 15).

## 12. Before the app is shared
- Done (31 Dec 2026): the last hosted test accounts are deleted.
- Open items 13 and 15, deferred security emails.
- Free hosted Supabase pauses after about a week idle.
