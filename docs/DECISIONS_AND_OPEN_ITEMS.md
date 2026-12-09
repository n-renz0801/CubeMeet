# Decisions and open items (ACTIVE, condensed 9 Dec 2026)

This file holds only the CURRENT rules, organized by topic. The full dated history (about 210 KB, every session) is in `docs/archive/DECISIONS_AND_OPEN_ITEMS-full-to-session52.md`: do not upload or read it unless a decision cannot be found here. When a decision changes, EDIT the line here; do not add a dated section. Add new Phase 5 screen rules under "Phase 5" in at most 5 lines per screen.

## 1. Stack and architecture (approved)
- Restart; Expo SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase (Singapore). Not SDK 58, NativeWind v5 or Tailwind 4.
- Direct Supabase access, RLS everywhere (enable manually in every migration), RPC for atomic operations. No custom API, worker, Next.js, monorepo or paid hosting.
- TNoodle: pre-generated scrambles imported by organizers; no separate service for now.
- Baseline security: new public tables start with no anon or authenticated privileges; every table follows `docs/ARCHITECTURE.md` (RLS, explicit grants, per-operation policies, pgTAP tests). `service_role` defaults unchanged; the app never uses the service-role key.
- Generated types `src/types/database.types.ts` are ignored by Prettier and regenerated after each schema change. Writes go through `security definer` functions (fixed `search_path`, execute for `authenticated` only); tables have no client insert/update policies.
- Navigation: four bottom tabs (Home, Cubemeets, Communities, Profile) with a notification bell. Visitors browse signed out; auth screens are a route group `(auth)` on top of the tabs. Web shows tabs at the TOP (open item 10).

## 2. Design system
- "Sticker" direction, light mode. Colors: primary `#2457F5`, ink `#151A24`, surface `#F6F7F9`, Ongoing green and `success` `#17803D`, error and DNF red `#C62828`, warning and +2 orange `#C2570C` (open item 9). Cube colors carry meaning only (status, penalties).
- Fonts: Bricolage Grotesque headings, Instrument Sans body, tabular numerals for times; one `font-*` utility per weight (see `tailwind.config.js`).
- Tab bar: system `NativeTabs`, white, ink icons, primary selected (indicator pill on Android).
- Gradient header (`GradientHeader`): `#1B3FB8` to `#3E6CF0`, white text. Bell badge on it is WHITE with blue text (red is reserved for DNF). Exception (owner): Cubemeets area bell is a pale circle `#E8EDFC`, navy bell, red badge `#DC2626` (`BellButton pale`).
- Profile and Settings (tonal style, owner choice A): white groups on `surface`, faint dividers (ink 8 percent), tonal buttons, no outlines on content, visible gray text-field border. Older screens are not restyled unless asked. Profile tab shows avatar, name, @username, bio, "Joined Month Year", tonal "Edit profile". Settings (gear in the Profile header): groups Sign out other devices, Terms and Privacy, Log out; account deletion row to come.
- Rules for every NEW screen: standing brief, corner scale and `CARD_SHADOW` (see `CLAUDE.md`). Status chips always carry the word. Unnamed Cubemeet or draft is "Untitled Cubemeet" everywhere. Character counters sit UNDER their box, right-aligned, muted 14 px gray. Dialog cards 16, small row buttons 10.
- Status chip colors: Draft `#FFEDD5`/`#9A3412`, Ongoing `#DCFCE7`/`#166534`, Upcoming `#EDE9FE`/`#6D28D9` (Review uses `#4C2FA8` on `#EDE9FE`), Concluded `#F3F4F6`/`#4B5563`.
- Form errors use the separate `error` token (same value as DNF red) with icon and message. `TextField invalid` (red border, no message) only when another element explains the error.

## 3. Auth and accounts (built, verified on Android)
- Sign-up: username 3 to 20 (a-z, 0-9, underscore, lowercased), display name 1 to 40, password 8+ with upper, lower, digit (`PASSWORD_RULES` in `sign-up-api.ts` is the single source). Live username check via `username_available` after a 400 ms pause (never lists names). Terms and Privacy checkbox required.
- Email confirmation and password reset use a one-time 6-digit CODE (not a link): `verifyOtp`; hosted OTP length 6, expiry 3600 s; `OTP_LENGTH` must match. Resend cooldown 60 s.
- Login: Edge Function `login` (verify_jwt false), one generic 401 for unknown username, unknown email and wrong password, minimum failure delay 500 ms, 429 for rate limit; returns `email` in its 403 `email_not_confirmed` answer so the app resends a code and opens `/verify-email`. Per-IP limits via forwarded IP.
- Enumeration safety: the sign-up and forgot flows show the same screen for everyone; Edge Function `account-email` (kinds `signup_existing`, `forgot_username`; port 465; cooldown one mail per address and kind per hour tracked by SHA-256 hash in `account_email_sends`) sends the owner mail or the username. Deployed with `--no-verify-jwt`.
- SMTP: Gmail through the dedicated account `cubemeet.app.official@gmail.com` (no domain yet). Email confirmation is ON on hosted. Local and hosted email templates must stay in step.
- Session storage: AES-256 (aes-js 3.1.2, CTR) in AsyncStorage with the key in `expo-secure-store`; `src/lib/auth-storage.native.ts` (native) and `auth-storage.ts` (web). An undecryptable session is deleted. Review any change to this code carefully.
- Log out is in Settings (this device scope). "Sign out other devices" uses `signOut({ scope: "others" })`; access tokens cannot be revoked, so another device may work until expiry.
- Deferred by owner (handoff 15): a password reset does NOT sign out other sessions; the `password_changed` email is NOT enabled. Conflicts with PRD section 15: revisit before release.
- Legal screens `/legal/terms` and `/legal/privacy` are plain-language DRAFTS (not legal advice), one shared `LEGAL_VERSION` (currently `2026-12-08-draft`) accepted at sign-up. Before release: owner review, check against built features, describe "Deleted User" retention and public profile pictures, decide how existing accounts accept a new version (open item 13).
- `profiles`: id = Auth user id, no foreign key to the auth users table (the row outlives the Auth user), nullable lowercase username, display name, bio up to 300, `avatar_path`, `created_at`, `deleted_at`, accepted terms version and time. Visible only to signed-in users and only when `deleted_at is null`; created by a privileged function at sign-up.

## 4. Profile pictures (built, verified Android and web)
- Public `avatars` bucket, 1 MB, `image/jpeg` only, random file name `<own id>/<uuid>.jpg`, `cacheControl` 60 s; storage policies insert, select, delete for the caller's own folder; `avatar_path` updatable by column grant plus check constraint `profiles_avatar_path_valid`.
- App: photo library only (no camera), system square crop, 512 by 512 JPEG, quality 0.8. Order: upload new file, update `avatar_path`, delete old file (best effort). A deleted file's exact URL can keep answering for a while (CDN), harmless because every upload has a new name.
- `storage.objects` cannot be deleted by SQL (protect trigger): use the Storage API. Size and MIME limits are enforced by the Storage API, not Postgres.

## 5. Account deletion (DESIGNED and approved, NOT built)
- Blocked while the person owns a community or created an unconcluded Cubemeet (they must hand over or delete first). Confirmation: password again, then one final warning screen.
- Anonymize in place (username cleared, name "Deleted User", bio and avatar cleared, avatar file removed, `deleted_at` set), then delete the Auth user. Removed: friendships and requests, notifications, drafts, memberships (non-owner), organizer roles and registrations in unconcluded Cubemeets. Kept as "Deleted User": results, solves, rankings, records, Activity History, announcements, roles in concluded Cubemeets. No grace period, no undo, no export.
- Server: Edge Function `delete-account` (needs the secret key) calling SQL functions; MUST call `release_user_communities` AND `release_user_social` and remove the avatar file via the Storage API with the service role. Screen at `/delete-account`, row in Settings below Log out (red). Each later phase adds its own deletion rule. pgTAP tests plus a hosted script test.

## 6. Communities (Phase 3, built, Android verified)
- Names unique ignoring case, 3 to 50 chars, letters in any language, digits, spaces and `. , ' & - _ !`; description up to 300. Membership `open` or `approval`; switching to open makes all pending requests members. The owner also has a `community_members` row; owner identified by `communities.owner_id`.
- Any signed-in user can see members and pending requests. All writes via RPC (`create_community`, `update_community`, `join_community`, `respond_to_join_request`, leave, remove, delete). Errors arrive as SQLSTATE P0001 with the code as message (e.g. `not_owner`, `name_taken`, `already_member`, `owner_cannot_leave`): map them in the app. Locks prevent a join slipping in during a switch to open.
- Communities list ordered by name; member rows open the person's profile.

## 7. Friends and notifications (Phase 4, built)
- Friend requests: re-send allowed any time after a rejection; only cap is 100 pending outgoing (`too_many_pending`). Declining DELETES the friendship row. Notifications are created inside the functions (no triggers). RPCs `send_friend_request`, `respond_to_friend_request`, `cancel_friend_request`, `remove_friend`, `search_users`. Error codes include `incoming_request_exists` (app shows Accept).
- Anti-spam gap (revisit before release): send, reject, send again notifies each time; same for invitations.
- Hosted API max rows is believed to be 1000; Friends screen relies on it. Test data in pgTAP uses unique tokens (`bobzq_t`) because the local DB holds real test profiles.

## 8. Slice 3e invitations and ownership transfer (built)
- Owner invites friends first, search for anyone. Inviting someone with a pending join request is blocked (approve it instead). Cap 100 pending invitations per community; one pending invitation per person and community; one pending transfer per community.
- Transfer to any registered user; owner chooses `leave_after` (stay as member is preselected). Only the recipient is notified. Invitations and transfers never expire and can be withdrawn; history rows are kept with a status. Becoming a member by any path closes the pending invitation as `accepted`; a join request alone does not.
- Notification rows have inline Accept and Decline. Transfer dialog is its own `Modal` (`ConfirmDialog` is red-action only). The PRD was not changed for the leave-or-stay choice.

## 9. Phase 5 Cubemeet creation (current; design-and-shell pass, NO database yet)
- Process (owner): design each screen (picture made with another AI from a written brief), then build it as a SHELL with sample data right after. No migration until the rules are answered one question at a time and written here. Order (owner, 10 Dec): build screen 10 as a shell, then do the real database for slice 1 (screens 01 to 09) plus the read side of screen 10 BEFORE more shells; screens 11 and later each get a shell, then their own database step. Do not finish all 24 shells first.
- Creation flow: ONE route `src/app/create-cubemeet.tsx`, step state 0 to 3 (0 Basic Details, 1 Events, 2 Rounds, 3 Review). Events and Rounds are dimmed "Coming later" placeholders until Phase 7 (Back at the left of Continue, same width); the step indicator is not tappable (Claude's proposals, unconfirmed).
- Cubemeet fields: name (required), description, location, dates and time zone, community, cover image. "Additional notes" was DROPPED. Defaults: community Independent, location "Not specified", dates "Not set". Shell limits (name 100, description 500; location 100, 200, 500, 50, 300) are NOT confirmed.
- Screen 01 Cubemeets tab: search (own list only), Create card, Drafts then Ongoing, Upcoming, Concluded with "See all"; switch All, Ongoing, Upcoming, Concluded (drafts not in it); role chips Creator and Organizer; loading, empty, error states approved. `SHELL_STATE` must stay "ready".
- Screen 02 Create (Basic Details): three groups Details, Where and when (Location, Dates and time zone), Extras (Community, Cover image); one primary Next; no autosave chip; light-blue backdrop with cubes (`create-header-backdrop.tsx`, `CREATE_PAGE_BG` `#F3F6FE`). Screens 03 Location sheet, 04 Dates and time zone sheet, 04b Community sheet (radio, "Independent" default): modal bottom sheets, 28 px top corners, 44 px close circle, Confirm writes the row. Rows show caption, value, detail line.
- Screen 05 Review: title "Review", gray subtitle on the sheet, step 4 active, hero card, "Where and when" and "Community" groups with Edit, "Events and rounds" flat row "Added later", callout "goes live right away as Upcoming", gradient "Create Cubemeet" pill, tonal Back and "Save draft" (shell fake save, then the Cubemeets tab; see screen 09). No Edit on the cover until slice 5. Frames switched by `REVIEW_SHELL_STATE`.
- Screen 06 Created: after Create, `router.replace`; success mark, "Cubemeet created", hero card, fixed bottom bar "View Cubemeet", "Share", "Back to Cubemeets"; no close circle. Shell data in `created-cubemeet-store.ts` (delete at build). View and Share are alerts until screens 10 and the sharing screen exist.
- Screen 07 Your drafts: opens from "See all" on Drafts; header FINAL (do not change unless asked; `GLOW_RINGS` 80); rows with `CubemeetCover` 56 px, name (2 lines), "Last saved", 44 px trash circle; newest first; no Draft badge here. `DRAFTS_SHELL_STATE` must stay "ready".
- Screen 08 Delete draft dialog (own `Modal`, `delete-draft-dialog.tsx`): ONE confirmation, no undo, shows which draft, red "Delete draft", safe "Cancel"; four frames. Shell: Delete shows a spinner for 900 ms, then removes the row on screen (it returns on reload); preview switch `DELETE_SHELL_STATE` ("ready", "deleting", "error"; keep "ready"). Delete exists ONLY on Your drafts (owner, 10 Dec: no trash on the Cubemeets tab draft card). The picture is not saved in `docs/design`.
- Screen 09 Leave without saving (`leave-draft-dialog.tsx`, built session 53): NO autosave (owner chose the picture's model over autosave). A draft is saved only by "Save draft" (Review button or this dialog). The dialog opens on Back from step 1 (header arrow and Android Back) when the person has set a value; defaults (Independent, "Not specified", "Not set", default cover) do not count; with a database: only when changed since the last save. Centered popup like screen 08, no big top tile, draft tile beside the name ("Untitled Cubemeet" when unnamed); frames ready, saving, error; actions Save draft, Keep editing, red "Leave without saving".
- After a successful save (dialog or Review) the person leaves to the Cubemeets tab. Resume opens the step they were on when saved (store the step with the draft). Shell: fake save 900 ms; switch `LEAVE_SHELL_STATE` (keep "ready"). Not verified: iOS swipe-back may skip the dialog. PRD section 5 line "save automatically" changed to "save when the person chooses".
- Shell files to delete at the real build (slice 1): `cubemeets-sample-data.ts`, `drafts-sample-data.ts`, `created-cubemeet-store.ts`, `SAMPLE_COMMUNITIES` in `community-sheet.tsx`. Then rules first, migration, tests, real data; Your drafts loads drafts newest saved first.
- The screen 07 picture is NOT saved in `docs/design/` (owner; do not ask again). Save `p5-05-review.png`, `p5-06-created.png` (check `p5-04b-community.png`) if Renz still owes them; the screen 08 picture is NOT saved (owner, 10 Dec).

## 10. Open items (do not invent answers)
1. Post-conclusion result correction policy (propose a narrow process; do not implement until approved)
2. Detailed statistics beyond approved profile statistics
3. TNoodle integration and licence compatibility
4. Exact WCA calculation and inspection-rule verification
5. Event-specific scramble support
6. Account deletion build (designed, section 5; waits for the tables it must handle)
7. Permission edge cases (creator, organizer, participant, logged-in non-participant, visitor)
8. Round and qualification interactions (manual overrides, recalculation after confirmed advancement)
9. Orange `#C2570C` is about 4.2:1 on `surface` (below 4.5:1 for small text): use on white or as a badge fill with white text until decided
10. Web tab bar position (top instead of bottom)
13. `terms_version` has no allow-list; decide the rule with the reviewed legal texts
15. Before release: buy a domain and move email to a verified sender (Gmail SMTP caps about 500 per day)
- Phase 5 open: draft cards on the Cubemeets TAB (no delete there, decided; lose the orange "Draft" chip? unasked); default cover image (placeholders now); which communities the real Community sheet offers; whether older screens get the new shadow and corner scale (offer one screen at a time only on request); Review emblem 44 vs "Independent" tile about 38; when older screens get the gradient header.
- Items 11, 12, 14 are resolved (history in the archive).

## 11. Deferred features (do not implement initially)
Cubemeet discussion boards; participant chat; Cubemeet activity feed; friend activity feed; push notifications; Google sign-in; dark mode; additional languages; announcement image attachments; guided onboarding; custom events; advanced analytics; advanced discovery filters; account deactivation; image galleries; QR customization; advanced image editing; external Stackmat integration; custom solve formats. Also deferred: security notification emails and sign-out of other sessions after a reset (PRD section 15).

## 12. Before the app is shared
- Delete ALL hosted test accounts (`testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk`, `unconf_test`): auth user, leftover profile row AND files in their `avatars` folder; also check no `communities`, `community_members`, `friendships`, `notifications`, `community_invitations` or `community_ownership_transfers` rows remain (profiles has no link to auth users).
- Resolve open items 13 and 15, the legal texts, the anti-spam gap, and the deferred security emails.
- Environment notes: emulator "Bluetooth keeps stopping" is an emulator crash, not the app; 6 npm audit vulnerabilities come from the Expo template.
