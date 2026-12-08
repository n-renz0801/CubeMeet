# Decisions and open items

## Approved decisions
- Complete restart; the previous CubeMeet implementation is not reused
- Stack: Expo SDK 57, Expo Router, TypeScript, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase (not SDK 58, not NativeWind v5, not Tailwind 4)
- Direct Supabase access, RLS everywhere, RPC for atomic operations; no custom API, worker, Next.js or monorepo; no paid hosting at the start
- TNoodle: start with pre-generated scrambles imported by organizers; no separate service for now
- Supabase CLI v3 via `npx supabase`; hosted commands need `--remote`
- Dev setup: Windows, VS Code, Android Studio emulator Medium_Phone, Expo Go 57.0.9, dedicated Supabase project (Singapore)
- Env vars: `EXPO_PUBLIC_SUPABASE_URL` (base URL) and `EXPO_PUBLIC_SUPABASE_KEY` (publishable key)
- Automatic RLS was not offered in the dashboard: enable RLS manually in every migration

## Open items (resolve before the relevant phase; do not invent answers)
1. Authorized post-conclusion result correction policy (propose a narrow process; do not implement until approved)
2. Detailed statistics beyond approved profile statistics
3. Final TNoodle integration and licence compatibility
4. Exact WCA calculation and inspection-rule verification
5. Final event-specific scramble support
6. Exact account deletion and historical record retention behaviour (DESIGN written 8 Dec 2026, see "Account deletion design" at the end of this file; building it waits for the phases that add the tables it must handle)
7. Remaining permission edge cases (creator, organizer, participant, logged-in non-participant, logged-out visitor)
8. Remaining round/qualification interactions (manual overrides, recalculation after confirmed advancement)
9. Orange `#C2570C` (warning and +2) has about 4.5:1 contrast on white but only about 4.2:1 on the `#F6F7F9` surface, below the 4.5:1 rule for small text. Until decided, use it on white cards, or as a badge fill with white text. Decide (keep or darken slightly) before the first screen that shows orange text on the surface color

## Deferred features (do not implement initially)
Cubemeet discussion boards; participant chat; Cubemeet activity feed; friend activity feed; push notifications; Google sign-in; dark mode; additional languages; announcement image attachments; guided onboarding; custom events; advanced analytics; advanced discovery filters; account deactivation; image galleries; QR customization; advanced image editing; external Stackmat integration; custom solve formats.

## Known environment notes
- The Android emulator sometimes shows "Bluetooth keeps stopping" even after a cold boot; it is an emulator system-app crash, not an app issue.
- 6 npm audit vulnerabilities exist from the Expo template; review before any release, never run `npm audit fix --force`.

## Decisions made in the Phase 1 conversation (3 Dec 2026)
- Navigation: four bottom tabs (Home, Cubemeets, Communities, Profile) with a notification bell in the header. Home is discovery; Cubemeets shows the ones you are in or run.
- Design direction "Sticker", light mode only. Colors: primary cube blue `#2457F5`, ink `#151A24`, surface `#F6F7F9`, Ongoing green `#17803D`, +2 and warning orange `#C2570C`, DNF red `#C62828` (decided; about 5.6:1 on white and about 5.2:1 on the surface). Cube colors carry meaning only (status, penalties), never decoration.
- Fonts: Bricolage Grotesque for headings, Instrument Sans for body, tabular numerals for all times. In React Native each weight is its own font family, so Tailwind has one `font-*` utility per weight (see `tailwind.config.js`); `font-bold` does not select a font file. Font names must match the keys registered in `useFonts` in `src/app/_layout.tsx`.
- Use all available design skills when designing UI (frontend-design, impeccable, ui-ux-pro-max, design-system, brand). Their scripts are not runnable in chat, so apply their rules by hand: tokens in three layers (primitive, semantic, component), contrast of at least 4.5:1, touch targets of at least 44 px, no emoji icons, sentence-case plain copy, bell and tab bar behave predictably.
- Show visual options in chat before coding visual work.
- Header: option A "Flat" (white bar, thin ink line under it, Bricolage Grotesque bold title, plain bell). Not chosen: B "Sticker bell" and C "Blue band".
- The unread badge on the bell is blue (`primary`) with white text, never red, because red is reserved for DNF.
- Tab bar: system `NativeTabs`, styled only through its props (`backgroundColor`, `iconColor`, `indicatorColor`, `labelStyle`). White bar, ink for unselected, primary blue for selected, so selection is not shown by color alone on Android (indicator pill). `NativeTabs` and the bell icon need plain color strings, so those files keep constants that mirror the `ink`, `primary` and `card` tokens; change both places if a token changes.
## Decisions made later in Phase 1 (3 Dec 2026)
- Phase 1 stays tooling-only: no product tables yet. `profiles` stays in Phase 2 (Authentication and profiles), as in ROADMAP.md.
- Baseline security: new tables and sequences that postgres creates in public get no anon or authenticated privileges by default. Every table follows the pattern in docs/ARCHITECTURE.md (RLS, explicit grants, per-operation policies, tests).
- Local database work uses Docker Desktop and the Supabase CLI v3 local stack. Hosted changes need `--remote` and are always a separate, deliberate step.
- `service_role` default privileges were left unchanged; the app never uses the service-role key.
- Generated types (`src/types/database.types.ts`) are ignored by Prettier and regenerated after every schema change.

## Open items added later in Phase 1 (3 Dec 2026)
10. Web tab bar position: on web the four tabs render at the top of the screen, while the approved navigation is bottom tabs (as on Android). Probably the NativeTabs web fallback (not verified). Decide whether to leave it, or to build a bottom tab bar for web, before the first screens that depend on the layout.

## Decisions made at handoff 02 (3 Dec 2026)
- The hosted push of the baseline migration is deferred until Phase 2 needs it. The owner did not answer "now or later", so the default is later; the owner can change this at any time.
- The next work is the Phase 2 plan (text only), then the first product migration after approval.

## Decisions made in the Phase 2 planning conversation (5 Dec 2026)
- Phase 2 scope: sign-up, email verification, username or email login, forgot password, forgot username, sessions, Terms and Privacy screens, own-profile editing (display name, bio, picture), and account deletion as a design only. Friends, user search and notifications stay in Phase 4.
- One product table in Phase 2: profiles (id equals the Auth user id; lowercase username; display name; optional bio; avatar path; created date; deleted marker; accepted terms version and time). Select for logged-in users only and only for rows not marked deleted; no direct client insert (a privileged function creates the row at sign-up); users update only their own display name, bio and avatar; no client delete.
- Auth emails: a free-tier SMTP provider for real emails; the built-in Supabase sender only for local development.
- Login by username or email runs in an Edge Function that returns the same generic error for an unknown username and a wrong password, and rate limits attempts. Forgot-username shows the same message whether or not the email exists, and sends the username only if an account exists.
- Logout passes the current-session scope explicitly (the default signs out every device). Sign out other devices is supported.
- Profile picture upload is the last step of Phase 2; a placeholder avatar is used until then. It may move to the start of Phase 3 without blocking anything.
- Account deletion rule (open item 6, structural part): the profile row outlives the Auth user. Deletion anonymizes the profile in place ("Deleted User", username, bio and avatar cleared, deleted marker set) and then removes the Auth user. Future tables must reference the profile id, never the Auth user, so results never cascade away. A freed username can be registered again. The deletion function itself is built later, once tables reference users.
- Terms and Privacy: required checkbox at sign-up; the profile stores the accepted version and time. Claude drafts plain-language texts marked as drafts, not legal advice; the owner reviews them before any public release.
- Email change is out of Phase 2.
- Security notifications in Phase 2 are email-only (password changed or reset, other sessions signed out). No in-app security notifications until Phase 4.

## Still to verify in the current docs before the relevant Phase 2 step
Status on 8 Dec 2026: the SMTP limits and the existing-email behavior are settled (see the SMTP step and handoffs 11 to 14). A password-changed email exists as a Supabase setting (handoff 10); the hosted toggle was not checked. No check of a per-device session list is recorded. What an account owns at deletion is decided in "Account deletion design".
- Free-tier limits of the chosen SMTP provider.
- How sign-up and password reset behave when the email already exists (enumeration safety).
- Whether the security emails are a Supabase project setting.
- Whether a per-device session list exists.
- Open item 6 still needs the decision about what happens to things an account owns (communities, cubemeets) when it is deleted; this waits for Phase 3.

## Decisions made later in the Phase 2 conversation (5 Dec 2026)
- Rate limiting Option A: Supabase built-in per-IP limits with the real user IP forwarded by the login Edge Function (secret key plus the Sb-Forwarded-For header). No custom attempts table now; a per-identifier counter can be added later as its own step. IP forwarding must be enabled in the hosted project's rate-limit settings during hosted setup.
- Auth settings live in `supabase/config.jsonc` (CLI v3). Local settings: password minimum 8, lower_upper_letters_digits, email confirmations on.
- Login Edge Function: verify_jwt false, publishable key required, identical generic error for unknown username, unknown email and wrong password, minimum failure delay of 500 ms so timing does not reveal whether an account exists. `email_not_confirmed` is returned only with the correct password. The app type check excludes `supabase/functions`.
- Log-in screen design: Option A (labels above standard bordered fields, inline filled blue Log in button, outlined Create account button under a divider). Recovery placement 1: a single "Need help logging in?" link under the password field leading to a help screen with two rows (Reset your password, Find your username).
- Signed-out Profile tab: avatar placeholder, heading "Log in to see your profile", body "Create an account to build your cubing profile.", filled Log in button, outlined Create account button. Terms and Privacy links are added when the legal screens exist.
- Navigation: visitors can browse logged out; auth screens open on top of the tabs from a route group `(auth)`; session state lives in `src/features/auth`.
- Bio limit is 300 characters (profiles table constraint).

## Open items added in the Phase 2 conversation (5 Dec 2026)
11. RESOLVED on 7 Dec 2026 (see Decisions made after handoff 04): form errors use the separate `error` token, same red as DNF.
12. RESOLVED on 7 Dec 2026 (see Decisions made after handoff 04): secure session storage, option A.
## Decision made after handoff 03 (7 Dec 2026)
- Work like PisoPulse: hosted setup (push the baseline and profiles migrations, deploy the login function, apply the password rules, enable IP forwarding) comes before the log-in screen, so day to day only `npx expo start -c` is needed. Email confirmation stays off on the hosted project until the free-tier SMTP provider is set up, and is turned on before the app is shared. The local Supabase stack stays as a test bench for new migrations and SQL tests before each hosted push.

## Notes from 7 Dec 2026 (hosted setup session)

- Hosted Auth password rules were set by hand in the dashboard, not with config push: pushing config.jsonc would also push local email confirmations ON and the local site_url. Run npx supabase config diff before any first config push on CLI v3.
- Hosted state verified: three migrations in the hosted history, profiles has RLS on, login function deployed, weak passwords rejected with weak_password, IP address forwarding on, email confirmation OFF until the SMTP provider is set up.
- Hosted login checks passed: identical generic 401 body in all failure cases; median failure time for real and unknown accounts within about 45 ms (10 alternated rounds after warm-up); the first calls after idle are slow (about 1.4 s).
- Open item, account deletion design: as far as the matched migration lines show (the whole file was not read), profiles has no foreign key to the auth users table, and deleting an auth user left the profile row behind. deleted_at and the nullable username fit a soft delete. Deletion must clear the username, set deleted_at and delete the auth user together. Read the full migration to confirm before designing.
- Sign-up metadata: hosted accepted terms_version "draft" in a test sign-up. Check whether the trigger validates the value before building the sign-up screen.
- The hosted check scripts were run from the temp folder and are not in the repo.

## Decisions made after handoff 04 (7 Dec 2026)
- Open item 12 resolved, secure session storage option A (commit f8baff1). On Android and iOS the session is AES-256 encrypted (aes-js, CTR mode, a fresh random key for every write) and stored in AsyncStorage, and the key is kept in expo-secure-store (WHEN_UNLOCKED_THIS_DEVICE_ONLY). This is the pattern from the Supabase React Native authentication guide. On web the storage is left undefined, so supabase-js uses the browser localStorage (browsers have no secure storage).
- Files: `src/lib/auth-storage.native.ts` (Android and iOS), `src/lib/auth-storage.ts` (web), `src/lib/supabase.ts`. Metro picks the .native file on Android and iOS.
- A stored session that cannot be decrypted (missing key or failed marker check) is deleted and treated as signed out. If SecureStore cannot be read at that moment, the data is kept and the app acts signed out for now.
- Packages: expo-secure-store, react-native-get-random-values, aes-js pinned to exactly 3.1.2 (the code uses the 3.x API), @types/aes-js. Keep these libraries up to date. Review any change to the storage code carefully, because small changes can introduce subtle security problems.
- Not yet verified: that a real session survives closing and reopening the app (needs the log-in screen), and iOS.
- Open item 11 resolved, option A: form errors use a separate `error` semantic token with the same value as the DNF red `#C62828` (about 5.6:1 on white and 5.2:1 on the surface). It colors the error text, the alert icon and the field border, always together with the icon and the message so color is never the only signal. `penalty-dnf` stays its own token, so either one can change later. Components that need a plain color string keep a mirrored constant (form-error.tsx, text-field.tsx).
- Log-in screen built (commit 547e7eb): Option A layout with the recovery link placement 1, plus a show/hide eye on the password field (approved 7 Dec 2026). Failure messages live in `src/features/auth/login-api.ts`: 401 wrong username, email or password; 403 email not confirmed; 429 too many attempts; network failure; anything else a generic server message. Empty fields are caught on the device with a message under the field. `/help` is a temporary stub until the help screen is built.

## Decisions made after handoff 05 (7 Dec 2026)
- A real log-in was verified on Android with a hosted test account (username testcuber0801): log-in by username and by email both work and the session survives fully closing and reopening the app. The gateway-401 doubt is settled. The account is kept for testing the signed-in screens; delete the auth user and its leftover profile row before the app is shared.
- Help screen built with the two approved rows. `/forgot-password` and `/forgot-username` are temporary stubs, replaced by the real screens later.
- Account deletion, structural part confirmed: the profiles migration deliberately has no foreign key to the auth users table, so the profile row outlives the auth user. Deletion is a soft delete done by one privileged function (clear the username, anonymize, set deleted_at, then delete the auth user). The function itself is built later.
- Sign-up check on hosted: Auth returns no field-level reason for a taken username, an invalid username or a missing display name (HTTP 500, no usable body). An existing email returns 422 user_already_exists while email confirmation is off.
- Sign-up approach (approved by proceeding): the screen checks the same rules as the database on the device (username 3 to 20 of lowercase letters, digits and underscore, trimmed and lowercased; display name 1 to 40 trimmed; password 8 or more with upper, lower and digit) and asks the new database function `username_available` before submitting. A generic fallback message stays for a lost race. The app sends the constant terms version `draft-1` until the legal texts are reviewed.
- `username_available(candidate)` answers for one candidate only, never lists usernames, returns false for a wrong format, a taken name or null, and treats the old name of a deleted account as free. Executable by anon and authenticated only.

## Open items added after handoff 05 (7 Dec 2026)
13. terms_version has no allow-list in the database (only 1 to 40 characters, not empty). Decide the real version rule before the public release, together with the reviewed Terms and Privacy texts.
14. RESOLVED on 8 Dec 2026 (see "Decisions made at handoff 14"). Original item: With email confirmation on, Auth hides whether an email is already registered. Re-check the sign-up behavior and messages at that point, and decide whether the screen needs different wording.

## Decisions made after handoff 06 (7 Dec 2026)
- Terms and Privacy links on the sign-up screen open TEMPORARY "coming soon" stub screens (`/legal/terms`, `/legal/privacy`), replaced when the legal screens are built (approved).
- Sign-up screen design approved from a mockup: Username, Display name, Email, Password (rule hint always visible, show or hide eye), required Terms and Privacy checkbox (the button stays enabled and the missing checkbox shows an error), filled blue Create account button, "Already have an account? Log in" link. Errors sit under their field in red with the alert icon.
- The username is checked while typing, after a 400 ms pause; a newer keystroke cancels the older check. Illegal characters or more than 20 characters show the format error at once, too short waits for blur or submit. If the check itself fails (no connection), the sign-up is not blocked.
- New `success` semantic token, `#17803D`: same value as the Ongoing status green (about 5:1 on white and 4.6:1 on the surface), but its own token so either can change. Used with a check icon and text, so color is never the only signal. A mirrored constant lives in `text-field.tsx`.
- Sign-up error mapping: 422 `user_already_exists` shows the email message, `weak_password` shows the password message, 429 shows the too-many-attempts message, a lost connection shows the network message, and anything else (including a lost username race, which Auth reports as HTTP 500) shows one generic message.
- With email confirmation on, `signUp` returns no session; the screen then shows a temporary "Check your email" panel until the verify-email screen exists.
- A second hosted test account, `signup_check_1`, was created through the sign-up screen; delete it with testcuber0801 before the app is shared.

## Decisions made after handoff 07 (7 Dec 2026)
- The password field shows its rules as a live checklist (At least 8 characters, An uppercase letter, A lowercase letter, A number) under the field. Unmet rules show an outline circle with gray text, met rules a green check with green text, so color is never the only signal. When all four are met, the checklist and its title are replaced by one green line, "Password meets all requirements", and the field border turns green. A server weak-password message still shows as the red error under the field.
- The rules live in one list (`PASSWORD_RULES` in `src/features/auth/sign-up-api.ts`) used by both the checklist and `validatePassword`, so the two cannot drift apart. They still mirror the hosted password settings.
- Sign-up with an existing email on hosted (confirmation off) was verified: 422 `user_already_exists`. Open item 14 (behavior once confirmation is on) is unchanged.
- Password field redesign (approved and built 7 Dec 2026): the "Your password needs" title and the long red weak-password sentence are removed. The four rules show in 2 columns with short labels (8+ characters, Uppercase letter, Lowercase letter, Number), always visible. After a failed submit with a weak password the unmet rules turn red with an alert icon and the field border turns red; an empty password shows only "Enter a password." The collapse to the green line "Password meets all requirements" and the server weak-password message are unchanged. This replaces the title and the long error sentence of the earlier checklist decision above.

## Decisions made after handoff 08 (7 Dec 2026)
- The password field redesign is built (commits 8202423 and 31285fa) and checked on Android. It replaces the earlier checklist with a title and the long red weak-password sentence.
- `TextField` has a new `invalid` prop: a red border with no message line. Use it only when another element on the screen says what is wrong (the password checklist does). A problem that nothing else explains still uses `error` with its message.
- The checklist falls back from two columns to one at a font scale of 1.3 or more.
- Still open: whether a minimal sign out comes BEFORE the verify-email screen (recommended) or after it. Asked again at the end of the session.
- A minimal sign out was built BEFORE the verify-email screen (the owner chose the recommendation): the signed-in Profile tab shows the display name, `@username` and a Log out button that signs out this device only (`scope: "local"`, passed explicitly). Commit bbb6fb3.
- Email confirmation uses a one-time CODE, not a link (approved 7 Dec 2026, same as PisoPulse). The "Confirm sign up" template shows `{{ .Token }}`; the app calls `verifyOtp({ email, token, type: "email" })` (the `signup` type is deprecated in the docs) and receives a session, so the person is signed in at once. No `site_url`, redirect or deep link is needed, and a mail scanner cannot use the code up. This replaces the earlier choice "return and log in", which was only asked and never built.
- The code length is 6 (`OTP_LENGTH` in `verify-email-api.ts` must match `auth.email.otp_length`, allowed 6 to 10), and the default expiry is 3600 seconds (`auth.email.otp_expiry`). Check both in the hosted dashboard at the SMTP step.
- Verify-email screen: one code field (digits only, paste-friendly, autofill), a 60 second resend cooldown, "Use a different email" back to sign-up. The template file is `supabase/templates/confirmation.html`.
- To do at the SMTP step: edit the hosted "Confirm sign up" template in the dashboard with the same text; add `auth.email.template.confirmation` (`subject` and `content_path`) to `supabase/config.jsonc` for the local stack and restart it; turn email confirmation on; test a real code end to end; re-check open item 14.
- Open: a person who signed up but never confirmed, then logs in, gets "email not confirmed" from the login function, which does not know their email address. Later, send them to the verify-email screen (the login function would need to return the address only after a correct password).
- Forgot-password uses a one-time CODE, like sign-up (approved 7 Dec 2026). Two screens in `src/app/(auth)`: `/forgot-password` (email field, Send code) and `/reset-password?email=...` (code field, new password field with the same rule checklist as sign-up, Reset password button, Resend code with a 60 second cooldown, "Use a different email" link). Either way the same screen and wording appear whether or not an account uses the email, so registered emails cannot be probed. Planned calls, to verify against the current docs before building: `resetPasswordForEmail(email)`, then `verifyOtp({ email, token, type: "recovery" })`, then `updateUser({ password })`; success leaves the person signed in and back on the tabs. If `updateUser` fails after the code worked, the session already exists, so a retry only sets the password. The recovery email template must show `{{ .Token }}`. The help screen row text changes from "We'll email you a link." to "We'll email you a code."
- Order change (approved 7 Dec 2026): forgot-username moves AFTER the SMTP provider step, because it needs an Edge Function that sends an email. Order now: forgot-password, legal screens, SMTP provider with the hosted and local templates, forgot-username, then email confirmation on.
- Open: after a password reset, should other sessions be signed out? Phase 2 decided security notifications are email-only. Check whether the `password_changed` notification template exists on hosted and decide at the SMTP step.

## Decisions made after handoff 09 (7 Dec 2026)
- Forgot-password with a code is built (commit efb07e6), as approved after handoff 08. The calls match the current Supabase docs: `resetPasswordForEmail(email)`, `verifyOtp({ email, token, type: "recovery" })`, `updateUser({ password })`. Resending a recovery code is another `resetPasswordForEmail` call.
- Enumeration safety on the send step: `sendRecoveryCode` reports only two failures, too many requests and a lost connection. Any other error is treated as success on purpose, because a failure that happens only for registered addresses (for example the email could not be sent) would reveal that an account exists. The screen then shows the same next screen and wording either way: "If an account uses [email], we sent a 6-digit code to it." A person who gets no code uses Resend.
- The code works only once. The screen remembers that the code was accepted, so if `updateUser` fails afterwards (weak password, same password, lost connection) a retry only sets the password, and Resend is hidden. After the code is accepted the person already has a session, as designed.
- After a successful reset the auth screens are closed with `router.dismissAll()` when `canDismiss()` is true, else `router.replace("/")`. Not verified, because `(auth)/_layout.tsx` was not read and no real code can be received yet.
- Hosted check: a recovery request for an unknown address returns 200 with an empty body. The known-address half is untested (a username was typed instead of an email). Repeat both calls after the SMTP provider is set up, because the built-in sender may behave differently for known addresses.
- To verify at the SMTP step: a real recovery code end to end, the code length against the hosted setting, the recovery template showing `{{ .Token }}`, where the screen lands after success, the `weak_password` and `same_password` messages, and the decision on signing out other sessions after a reset (still open).
- Legal screens built as drafts (commit 071959d). The Terms and the Privacy Policy share ONE version, accepted with the single sign-up checkbox. Open item 13 rule (recommended, applied by proceeding): the version is a date string kept in one constant, `LEGAL_VERSION` in `src/features/legal/legal-content.ts`, which the sign-up call stores as `terms_version`. It is `2026-12-07-draft` for now; the "-draft" ending is dropped when the reviewed texts are published. Change it whenever either text changes in a way that needs a new acceptance. The database keeps no allow-list (only 1 to 40 characters, not empty); add one only if unknown versions ever need to be rejected.
- The texts describe the plan for Phase 2, not only what is built. Before the public release, check every claim against the built features (profile editing, account deletion, sign out, the email provider), fill in the contact details (placeholder today) and have the texts reviewed. Points for the reviewer: the PRD sets no age restriction and no date-of-birth collection, so the drafts have no minimum-age or children section; the liability wording is deliberately modest; "we do not sell your information and we do not show ads" is the owner's plan as understood, to be confirmed.
- Not built: a way to ask existing accounts to accept a changed version (the drafts promise "we will ask you to accept the new version"). Decide when the texts are first published. Existing test accounts hold earlier values (`draft-1` or a draft date) and are deleted before the app is shared.
- Terms and Privacy Policy links are on the signed-out Profile tab and in the sign-up checkbox sentence. They are not on the signed-in Profile tab yet; decide when the settings screen is built.

## Decisions made at the SMTP step (7 Dec 2026)
- Provider choice: Gmail SMTP through a dedicated account, `cubemeet.app.official@gmail.com`, like PisoPulse (approved by the owner). Reason: the owner has no domain, and Resend needs one. Settings: host `smtp.gmail.com`, port 587 with STARTTLS, username the full address, password a Google app password (needs 2-Step Verification). The app password lives only in the Supabase dashboard, never in the repo or in chat; Google revokes app passwords when the account password changes, so if codes stop arriving, create a new one.
- Findings from current sources: the Supabase built-in sender allows 2 emails per hour and, on free projects, locks the template subject and body until custom SMTP is on; with custom SMTP the hosted rate limit showed 30 per hour. A free Gmail account allows about 500 recipients per day, and exceeding it suspends sending for up to 24 hours. Brevo (300 per day) and Resend (100 per day, 3,000 per month) were the alternatives; Brevo can use a single verified sender without a domain, Resend needs a domain.
- Hosted code length: the dashboard had Email OTP length 8, which did not match the app and the screens (6). It was changed to 6 (approved); `OTP_LENGTH` stays 6. Expiry stays 3600 seconds, and the template texts say "1 hour": change both if the expiry ever changes.
- Hosted templates "Confirm sign up" and "Reset password" now show `{{ .Token }}`. Email confirmation is ON on hosted.
- Owner-reported checks: a real forgot-password code and a real sign-up code worked ("all good"). Not reported in detail, so not recorded as verified: where the app lands after a successful reset (`leaveAuthFlow`), the resend result, the sign-up with an already registered email, and the log-in of an unconfirmed account. Open item 14 stays open until these are known.

## Open items added at the SMTP step (7 Dec 2026)
15. Before the public release, buy a domain and move email to a domain-verified sender through a real provider (Resend or Brevo), because Gmail SMTP caps at about 500 recipients per day and a Gmail sender is not a durable choice for a public app. Check the provider limits again at that time.

## Decisions made at handoff 10 (7 Dec 2026)
- Finding (owner-reported): signing up again with an already registered email, on hosted with confirmation ON, goes to the verify-email screen and no email arrives. Supabase hides whether an email is registered, so this is expected, but the screen text "We sent a 6-digit code to [email]" is then untrue and the person has no way out.
- Decision (owner chose option B): the verify-email screen says "If this email can start a new account, we sent a 6-digit code to it." and shows an "Already have an account? Log in" link under Resend that goes to the log-in screen. Same pattern as the reset-password wording. NOT built yet: it is the first task of the next session. Open item 14 stays open for the other unreported behaviors (Resend result, unconfirmed log-in message).
- Local email templates are committed (b15e571). Keep the local files and the hosted dashboard texts in step (subjects "Your CubeMeet verification code" and "Your CubeMeet password reset code", one-hour expiry wording).
- `npx supabase config diff` against hosted shows 17 differences, among them the hosted-only SMTP block, the hosted `site_url` `http://localhost:3000`, email `max_frequency` 1 minute on hosted against 1 s locally, MFA TOTP and SMS confirmations enabled on hosted, and pooler and storage vector settings. Rule: never run `config push` for this project without reading the diff; hosted auth settings are changed by hand in the dashboard. The hosted `max_frequency` of 1 minute matches the 60 second Resend cooldown in the app.
- The local `config.jsonc` has a commented `auth.email.notification.password_changed` block (enabled, subject, `content_path`), so a password-changed email exists as a Supabase setting. Check the hosted dashboard for it when deciding step 4 of handoff 10, together with whether a reset signs out other sessions (still open).
- Three hosted test accounts are expected: `testcuber0801`, `signup_check_1` and one created for the confirmation check (username not reported). The local stack holds a throwaway `local-check@example.com` account; it disappears with a local database reset.

## Decisions made at handoff 11 (7 Dec 2026)
- Sign-up with an already registered email follows the OWASP pattern (owner-approved; replaces the "option B" screen-only fix of handoff 10 as the main design): the same verify-email screen for everyone, a confirmation code for a new person, and one extra email from our own Edge Function `account-email` to the existing account owner ("Someone tried to sign up with your CubeMeet email", with the username and the way to log in or reset the password). The screen never reveals which case it is. The wording commit 5b58fb5 stays.
- Why a custom function: with confirmation on, Supabase Auth hides whether an email is registered and sends nothing to the existing owner, so the owner email needs our own code. Only a CONFIRMED, non-deleted account counts (`account_for_email`).
- Abuse limit: at most one such email per address and kind per hour, tracked by a SHA-256 hash in `account_email_sends`, never the address. The function answers the same body after the same minimum time (600 ms) in every case, sends in the background and never logs the address. The same table and `claim_account_email` will serve forgot-username (`kind` `forgot_username`).
- Known trade-off: the cooldown is used up even when the send fails, so the owner gets no second email for an hour. Accepted for now.
- Risk to verify first on hosted: Edge Functions cannot open SMTP ports 25 and 587 (third-party source, Brevo's Supabase page; confirm in the official Supabase docs). The code uses port 465 (secure) by default; another source says some Deno hosts also block 465. A local test cannot prove this. Fallback: an HTTPS email API (Brevo free tier 300 per day with a single verified sender; Resend needs a domain). The app password and any API key are set as Supabase secrets by Renz himself, never in chat or the repo.
- The email text tells the owner to tap "Need help logging in?" (the real label on the log-in screen).
- Hosted migration history now has six migrations (the two above were pushed 7 Dec 2026). Types were not regenerated: the app does not call these functions.
- Still unreported by the owner (open item 14 stays open): where the app lands after a password reset, the Resend result, the message of an unconfirmed log-in, the local Mailpit check, the third test account name.

## Decisions made at handoff 12 (7 Dec 2026)
- SMTP port finding: the official Supabase limits page says outgoing ports 25 and 587 are blocked for Edge Functions and does not list 465; another Supabase example says 25, 465 and 587 are unsupported on Deno Deploy. Tested on hosted: Gmail port 465 WORKS from the deployed `account-email` function. nodemailer stays; no HTTPS email API is needed.
- Hosted test of `account-email` (deployed with `--no-verify-jwt`; secrets `SMTP_USER` and `SMTP_PASS` set, the app password is a NEW one named for the function and separate from the dashboard one; `SMTP_FROM` not set, so the sender is the plain Gmail address): three calls answered `{"ok":true}` (unknown address 4386 ms on the cold start, confirmed address 883 ms, the same address again 1479 ms). Exactly ONE email arrived, for the confirmed address; it names the username; it arrived in the INBOX (not Spam). The repeat call within the hour sent nothing. A warm timing comparison (alternated known and unknown address) was NOT done.
- Sign-up wiring (commit 0e6b19f): `notifyAccountOwner(email)` in `src/features/auth/sign-up-api.ts`, called right after `supabase.auth.signUp` returns, for every outcome, never awaited, errors ignored; `sign-up.tsx` unchanged. Checked on WEB only: a new address gets only the Supabase code mail; an existing confirmed address gets the verify-email screen, identical to the new case, and one owner mail. Android and iOS untested.
- Owner-reported facts (answered one by one): after a successful password reset the app lands on the LOG-IN screen; Resend on verify-email sends a new code; the local confirmation template in Mailpit shows the code with the subject "Your CubeMeet verification code"; the local recovery template was never triggered.
- DEFECT found: a log-in with an unconfirmed account shows "Your email isn't confirmed yet. Open the confirmation link we sent you." The app now sends a 6-digit code, not a link, so the text is wrong. Fix together with the planned change that sends such a person to the verify-email screen.
- The cooldown rows (`account_email_sends`) were NOT cleared before the sign-up test and the owner mail still arrived, so no conclusion about the cooldown can be drawn from that run. The rows hold only hashes and are harmless; `delete from public.account_email_sends;` clears them.
- Open item 14 (sign-up messages with confirmation on): all facts are now known; what remains is the defect above.
- Hosted test accounts to delete before the app is shared (auth user AND leftover profile row each): `testcuber0801`, `signup_check_1`, `renz0801` (the confirmation-check account) and `jkgdfjkasdjfk` (the web test account of this session).
- Accepted trade-offs: the owner-mail cooldown (one per address per hour) is used up even when the send fails; any sign-up attempt that reaches Auth, even a failed one, can trigger the owner mail for an address that has a confirmed account.

## Decisions made at handoff 13 (8 Dec 2026)
- Android check of the sign-up wiring PASSED: with an address that has a confirmed account the screen is the same "check your email" screen as for a new address, and the owner email arrived in the Inbox. iOS untested.
- Forgot-username design (recommended by Claude, no objection from the owner): the `account-email` function gets an optional `kind` field (`signup_existing` by default, or `forgot_username`; any other value gives 400) instead of a second function; the cooldown uses the same table with the matching `kind`, one email per address and kind per hour. The second email has the subject "Your CubeMeet username" and names the username.
- The screen `src/app/(auth)/forgot-username.tsx` shows the same confirmation for every address ("If an account uses [email], we've sent its username to that address", it can take a few minutes, check spam, at most one email an hour). Only a lost connection (`FunctionsFetchError`) or a server failure is shown as an error, because neither reveals anything about the address; the function itself answers `{ok:true}` in every other case. "Back to log in" uses `router.replace("/login")`.
- All design skills were read for this screen (Operate mode: reused pattern from forgot-password, no new components).
- Code committed as 0e551eb; tsc, expo lint and Prettier clean. NOT deployed: the hosted function is still the old version, which ignores `kind`, so the screen must not be tried before `npx supabase functions deploy account-email --no-verify-jwt` (command taken from the CLI help; remote only, uses the linked project). The screen is untested on every platform.
- Lint finding: `react/no-unescaped-entities` rejects a plain apostrophe in JSX text; use `&apos;`.
- Still open from handoff 12: the unconfirmed log-in message says "Open the confirmation link", which is wrong now that the app sends a code.

## Findings after handoff 13 (8 Dec 2026)
- `account-email` with `kind` is deployed to hosted (`--no-verify-jwt`; secrets unchanged). Hosted script test, all as designed: `forgot_username` for a confirmed address sent one "Your CubeMeet username" email (Inbox, names the username, readable); the repeat within the hour sent nothing; an unknown address sent nothing; a call without `kind` still sent the sign-up owner email (its cooldown is separate); an invalid `kind` returned 400. Response times: cold start about 5.2 s, then about 0.8 to 1.1 s; the 400 took 230 ms.
- The `account_email_sends` cooldown rows were cleared with `delete from public.account_email_sends;` before the screen tests, so each real send could be seen.
- Forgot-username screen verified on web and Android (see IMPLEMENTATION_STATUS). "Use a different email" keeps the typed address in the field (accepted, it lets the person fix a typo). The lost-connection check was skipped. iOS untested.
- Still open: the unconfirmed log-in message, optional timing check and `SMTP_FROM`, the password-reset sign-out decision and `password_changed` notification, profile and settings screens.

## Decisions made at handoff 14 (8 Dec 2026)
- Unconfirmed log-in (owner chose the full fix): the `login` function returns the account's `email` in its 403 `email_not_confirmed` answer. It does so only in that branch, which Auth reaches after the password was accepted; a wrong password still gets the generic 401 answer. Checked through the app on Android: a wrong password for an unconfirmed account showed the generic message. The status codes were not read directly with a script.
- The app then resends a signup code (`resendSignupCode`, a failure is ignored on purpose) and opens `/verify-email` with `router.replace`, passing `email` and `from: "login"`. A successful verify goes back with `router.back()` or `replace("/")` as before. The verify-email screen uses its own wording for this case ("Your email isn't confirmed yet. We sent a 6-digit code to [email].") and hides "Use a different email" and "Already have an account? Log in", which only fit a sign-up.
- The hosted `max_frequency` of 1 minute means a resend within a minute of the sign-up mail can fail; the redirect still happens and the person can use Resend on the verify-email screen.
- Open item 14 (sign-up and log-in messages with confirmation on) is RESOLVED: every behavior is known and the one defect is fixed.
- Hosted test accounts to delete before the app is shared (auth user AND leftover profile row each): `testcuber0801`, `signup_check_1`, `renz0801`, `jkgdfjkasdjfk` and `unconf_test` (created 8 Dec 2026 for the unconfirmed log-in check, now confirmed).
- Not tested: the unconfirmed log-in redirect on web and iOS; the lost-connection state of the forgot-username screen (skipped by the owner).

## Decisions made at handoff 15 (8 Dec 2026)
- A successful password reset does NOT sign out the other sessions for now (owner decision; possible future update). The reset flow stays as built.
- The `password_changed` security notification email is NOT enabled for now (owner decision; possible future update). The hosted dashboard toggle was not checked.
- Contradiction to revisit before the public release: PRD section 15 lists security notifications and session revocation, and these two deferrals leave part of that unbuilt. "Sign out other sessions" in the settings screen (Phase 2 step 4) covers session revocation; the security notification emails stay open.
- Note for later: for `auth.email.notification.*` entries in `supabase/config.jsonc`, a CLI bug report says `content_path` is resolved from the `supabase` folder, not from the project root as for `auth.email.template.*` entries. Check this before adding a notification template.
- Phase 2 step 3 (password reset follow-ups) is closed. Optional `account-email` hardening (warm timing check, `SMTP_FROM`) stays open and can be done any time before the app is shared.

## Profile and settings design (8 Dec 2026)
- The owner found the first mockups too plain, then too outlined. After comparing three treatments the owner chose A: tonal, no outlines on content. White groups on the `surface` grey, faint dividers (ink at 8 percent), a solid blue Avatar (rounded square, no border), a tonal Button variant (light blue fill, blue text, about 5.3:1). The ink line under the header stays (header option A). Text fields keep a visible gray border on purpose, because a field edge needs enough contrast. Rejected: B faint hairline outline and C dark ink outline.
- Not decided: whether the older screens (help rows, auth screens, outlined secondary button) should be softened to match. That would be one decision across the whole app.
- Profile tab: Avatar, display name (32 px), @username, bio when set, "Joined Month Year" from `created_at` (the owner chose to keep this line), tonal "Edit profile" button. Edit profile screen: centered Avatar that follows the typed initial, display name with a counter (1 to 40), multiline bio with a counter (up to 300) and the hint "Optional. Shown on your profile.", Save changes.
- Settings screen (slice 4b, BUILT on 8 Dec 2026; see "Decisions made in slice 4b" below): reached by a gear icon in the Profile tab header, next to the bell. Grouped rows with a 36 px leading icon tile: Terms of Service and Privacy Policy (open the existing legal screens); "Sign out other devices" expands inline (no modal) with the text "You will stay signed in here. Every other device will need to log in again.", a tonal confirm button and a Cancel link, then shows a green line "Signed out of other devices." (calls `signOut({ scope: "others" })`); Log out is its own group with red text. Log out MOVED from the Profile tab into Settings in 4b (done). Account deletion stays a design only (slice 4c), no row yet.
- Built in slice 4a: `Avatar`, `Button` tonal variant, `TextField` `counter` and `multiline`, `BackHeader` `title`, profile API (`fetchOwnProfile` now returns bio and createdAt, `updateOwnProfile`, validators), the redesigned `SignedInProfile`, the `/edit-profile` route. Behavior: the display name is trimmed, a bio with only spaces is saved as no bio, a save with no change leaves without a network call, there is no unsaved-changes prompt, the Profile tab reloads when it comes back into focus and keeps the profile on screen if that refresh fails.
- Differences from the mockup: the Save button sits below the fields and is not pinned to the bottom (keyboard behavior on Android not yet checked against the sign-up screen); corner radius stays 8 px like the built components (the mockup showed 12 px); both counters sit under their fields on the right.
- RESOLVED (commit 2b99879): the `npx expo lint` warning in `signed-in-profile.tsx` (react-hooks/exhaustive-deps, `attempt`) is fixed. One `load` function is now called by the focus effect and by "Try again", and lint reports no warnings. The owner reported "all worked" after running the five Android checks (profile tab, edit profile, empty name message, save and refresh, log out); per-check details were not reported. Web and iOS are untested for these screens.

## Decisions made in slice 4b (8 Dec 2026)
- All design skills were read for this screen: `frontend-design`, `impeccable` (`SKILL.md`, `craft-floor`, `layout`, `typeset`, `operate`, `android`, `ios`), `design-system`, `brand`, `ui-ux-pro-max` (with `pro-rules`). Operate mode. No mockup was shown: the grouped rows, the tonal button and the style were already approved.
- Layout: three groups instead of one list: (1) Sign out other devices, (2) Terms of Service and Privacy Policy, (3) Log out. Reason: the legal rows open screens and sign-out is an action. Merging them is a one-line change. Dividers are ink at 8 percent and start at the label (64 px inset); the icon tile is ink at 6 percent.
- Sign out other devices: the row expands inline with the approved text. The confirm button is tonal and the Cancel link closes the panel. Success shows a green check and the line "Signed out of other devices." (the check means color is not the only signal) and is announced to screen readers. A failure shows `FormError` and the panel stays open. Tapping the row again collapses it and resets it to the confirm view.
- Caveat from the Supabase docs: `signOut({ scope: "others" })` ends the other sessions on the server and keeps this one. It fires no `SIGNED_OUT` event and returns an error on a server or network failure. An access token cannot be revoked until it expires, so another device can keep working for a short while (the token lifetime is a hosted auth setting that was not checked). The approved wording "Every other device will need to log in again." was kept; revisit it if exact wording matters.
- Log out MOVED from the Profile tab into Settings. After a successful log out the Settings route closes itself (`router.dismissAll()` when `canDismiss()`, else `router.replace("/profile")`), so the person lands on the signed-out Profile tab and Back does not return to Settings. A failed log out shows `FormError` under the group.
- The gear appears in the Profile header only when signed in. The gear and the bell are 44 px with a hit slop of 2 and a 4 px gap, so their touch areas do not overlap (Android guidance asks for 48 dp).
- Checked on Android by the owner: all nine checks worked and looked well, without per-check details. Web and iOS untested. Still not decided: whether the older screens should be softened to match the tonal style.

## Account deletion design (8 Dec 2026, slice 4c, DESIGN ONLY, nothing is built)

Decided by the owner (answers given in chat on 8 Dec 2026):
- Deletion is BLOCKED while the person is the owner of a community or the creator of a Cubemeet that is not concluded. They must hand it over (PRD section 5.4) or delete it first. A concluded Cubemeet keeps the person as its creator, shown as "Deleted User", because nobody needs authority over it any more.
- Confirmation: the person types their password again, then sees one final warning screen. No typed word and no emailed code.
- Registrations in Cubemeets that have NOT concluded are withdrawn with the normal withdrawal rule (PRD section 6.5: registrations, round assignments and solves are deleted). The confirmation screen lists those Cubemeets before the person confirms. Results in concluded Cubemeets stay.
- Already decided earlier: the profile row outlives the Auth user; deletion anonymizes the profile in place and then removes the Auth user; a freed username can be registered again; one privileged function does it.

Recommended by Claude and APPROVED by the owner as written (8 Dec 2026, all eight points):
1. Where: Settings gets a "Delete account" row in its own group below Log out (red label), which opens a normal screen at `/delete-account` (no modal).
2. Flow. (a) The screen first asks the server whether deletion is allowed. If it is blocked, it shows the communities and unconcluded Cubemeets the person must hand over, each opening its screen, and shows no password field. (b) If allowed, it lists what will be removed, what stays and the unconcluded Cubemeets they will be withdrawn from, then asks for the password. (c) A final warning screen ("This permanently deletes your account. You can't undo it.") with a red confirm button and Cancel. (d) On success the person is signed out and lands on the signed-out Profile tab with one line, "Your account was deleted." (e) On failure a `FormError` shows and nothing has changed, because the database part is one atomic function.
3. What is anonymized on the profile: username cleared, display name set to "Deleted User", bio cleared, avatar path cleared and the avatar file removed from Storage, `deleted_at` set.
4. What is REMOVED: friendships and friend requests in both directions, notifications, the person's drafts, community memberships (as a non-owner), organizer roles on unconcluded Cubemeets, and registrations and solves in unconcluded Cubemeets (the withdrawal rule above).
5. What STAYS, shown as "Deleted User": results, solves, rankings and records (PRs, CRs) in concluded Cubemeets; Activity History entries and announcements the person wrote; roles held in concluded Cubemeets. The deleted profile is not reachable and user search excludes it (PRD section 14.2).
6. Server design. The Auth user can only be removed with the admin API, which needs a secret key, so the function is an Edge Function `delete-account` (the architecture already allows an Edge Function for account deletion). It checks the caller, re-checks the password, calls a service-role-only SQL function that re-checks the block rules and does the database part atomically, and then removes the Auth user. The block check is repeated on the server, because the screen check alone is not protection. Order: database first, Auth user second; running the function again after a failure must be safe, and log-in must refuse an account whose profile has `deleted_at` set. Settle these details when it is built.
7. No grace period and no undo (the PRD says permanent; account deactivation is a deferred feature). No data export before deleting (not in the PRD).
8. Tests when built: pgTAP tests for the SQL function (blocked cases, withdrawals, anonymized fields, kept results) and a hosted script test for the Edge Function.

Build timing (open): the ROADMAP has no deletion step, and the function must handle tables that do not exist yet. Recommended: each later phase that adds a table referencing a person adds its deletion rule and pgTAP test in the same migration (communities in Phase 3, friends and notifications in Phase 4, Cubemeets in Phase 5, registrations and solves in Phases 6 and 8), and the screen and the Edge Function are built after Phase 4, then extended. Until then a test account is removed through the dashboard.

Also to do before the public release: the Privacy Policy draft must describe what is kept as "Deleted User" and what is removed (open item 13).

## Decisions made at handoff 16 (8 Dec 2026)
- The owner approved all eight recommended points of the account deletion design as written (recorded in "Account deletion design" above). Slice 4c is closed.
- Slices 4b and 4c were done in a continuation of handoff 15 in another Claude account; commits 2b99879 (lint fix), 75c8f72 (Settings), e4de17c and 7b1251e (docs). Handoff 16 was rebuilt from that conversation and the git log.
- Next: profile picture upload, the last Phase 2 step (it may move to the start of Phase 3). A short plan and one question come first. Questions NOT yet decided for it: how `avatar_path` is made updatable (its own column grant or a privileged function), the `avatars` bucket and its Storage policies, whether an Edge Function must validate and optimise the image now (the architecture lists image validation and optimisation as an Edge Function job), and whether to do it in Phase 2 or move it to Phase 3.
- The account deletion screen and Edge Function are NOT built; they wait for the phases that add the tables they must handle (see "Build timing" in the design section).
- Still not decided: whether the older screens (help rows, auth screens, outlined secondary button) should be softened to match the tonal style.

## Profile picture upload (8 Dec 2026, handoff 17, database part built and tested locally)

Decided by the owner (answered one by one in chat on 8 Dec 2026):
- Validation: bucket limits plus an on-device resize. No Edge Function for now. Revisit when Cubemeet cover images (Phase 5) need server-side checks of the real image bytes.
- The `avatars` bucket is PUBLIC and every upload gets a random file name (a picture loads from a plain URL; the old file is deleted when a picture is replaced).
- `profiles.avatar_path` is made updatable with a column grant plus a check constraint, not with a privileged function.
- The work stays in Phase 2.

Designed by Claude inside those decisions (the owner ran and committed the migration, no objection raised; not approved point by point):
- Bucket: `file_size_limit` 1 MB, `allowed_mime_types` only `image/jpeg` (the app always re-encodes to JPEG).
- Storage policies for `authenticated`, each limited to the folder named with the caller's own id: insert, select and delete. No update policy, because file names are never reused. The select policy is there because Storage is believed to need it for deletes (not proven).
- Check constraint `profiles_avatar_path_valid`: `avatar_path` is null or looks like `<own id>/<8 to 64 characters of a-z, 0-9 and dash>.jpg`. It does not check that the file exists.
- Migration `20261208090000_avatars.sql`, tests `avatars.test.sql` (20 checks), commit a0cfe45. Applied to the local stack, then pushed to hosted on 8 Dec 2026 (see the findings section below).

Findings:
- Storage has a protective trigger, `storage.protect_delete()`: a direct SQL delete on `storage.objects` fails with 42501 unless `storage.allow_delete_query` is `true` for the session. The Storage API sets it itself. Avatar files must therefore be removed through the Storage API (client `remove`, or the service role in an Edge Function for account deletion). The tests use `set local storage.allow_delete_query = 'true'`.
- The size and MIME limits are enforced by the Storage API, not by Postgres, so the SQL tests cannot prove them. A hosted upload check is needed.
- The local Storage grants let anon run a select on `storage.objects`; the policies return no rows to anon (tested).

Not decided yet (one question each, when the app part starts): library only or also the camera (recommendation: library only); crop (recommendation: 1:1 through the picker); output size and quality (about 512 px, JPEG); where "Change photo" and "Remove photo" sit on Edit profile (new UI pattern: mockup first); how a failure between upload, `avatar_path` update and deleting the old file is handled (recommended order: upload, update the profile, delete the old file as best effort).

Also to do before the public release: the Privacy Policy draft must describe profile pictures (public URL, stored until replaced or the account is deleted).

## Findings after the hosted push of the avatars migration (8 Dec 2026)
- The migration `20261208090000_avatars.sql` is on hosted (dry run listed only it; `migration list --remote` shows seven matching migrations). A hosted script check as `renz0801` confirmed the Storage rules: own-folder upload works, another folder and anon are refused (403 policy error), above 1 MB is refused (413), `image/png` and `text/plain` are refused (415), `avatar_path` accepts an own-folder path and refuses another path (check constraint 23514), the public URL serves `image/jpeg`, and a delete through the API works. The API reports the refusals as HTTP 400 with the real code in the body. Details are in `docs/IMPLEMENTATION_STATUS.md`.
- Finding: after a delete the exact public URL kept answering 200 (an owner read of the same URL too), while the folder listing no longer showed the file and the same file under a new query string returned 400. This is most likely CDN caching of the public bucket; how long it lasts was not measured.
- Consequences (Claude notes, not owner decisions): the app shows the picture named by `avatar_path`, and every upload has a new random name, so replacing or removing a picture is not affected. An old picture can stay loadable at its exact URL for a while after deletion, so the Privacy Policy draft should say that a deleted picture may remain available briefly from caches. When the app part starts, check in the current Supabase docs the `cacheControl` option of an upload (its default and effect) and ask the owner whether to set it; no recommendation yet.
- The check scripts live in the Downloads and temp folders, not in the repo.

## Profile picture, app part: decisions and approved design (8 Dec 2026)
Decided by the owner, answered one by one in chat (this settles most of the "Not decided yet" list in the section above):
- Source: the photo library only, no camera. A camera option can be added later without any database change.
- Crop (option A): the system picker crops to a square on Android and iPhone (`allowsEditing`; `aspect` is Android only and on iOS the crop box is always a square). Web has no crop screen, so the app crops the centre. On every platform the app also makes sure the saved picture is exactly square.
- Output: 512 px by 512 px, JPEG. The quality value 0.8 was proposed by Claude and is easy to change.
- Order for a change: upload the new file, then update `profiles.avatar_path`, then delete the old file (best effort). If the profile update fails after the upload, the app tries to delete the new file again. A failed delete of the old file leaves an unreferenced file with a random name, which is accepted.
- Design, approved from a mockup (the owner asked for the badge instead of the first idea, a labelled button): on Edit profile a small circular tonal badge with a pencil icon sits at the bottom-right of the Avatar. With no picture the badge opens the photo library at once. With a picture it expands a small inline menu under the avatar (no modal) with "Choose new photo" and a red "Remove photo"; tapping the badge again closes it. A picture change applies at once after the crop and does not wait for "Save changes", which still saves only name and bio. While uploading the badge shows its loading state, the menu is off and the avatar keeps the old picture until the new one is in. "Remove photo" has no confirmation. A failure shows a red line with an alert icon under the avatar and changes nothing. The touch area is at least 44 px (48 dp on Android), the badge has the accessible label "Change profile photo", and the menu announces whether it is open. The Avatar with a picture is the same rounded square as today, with no border.
Facts from the SDK 57 docs (read 8 Dec 2026):
- `expo-image-picker`: `allowsEditing` exists on Android and iOS only; opening the library needs no permission request; the config plugin adds camera and microphone permissions on Android by default, so with library only `cameraPermission` and `microphonePermission` are set to `false` in `app.json` (this takes effect in a real build, not in Expo Go).
- `expo-image-manipulator`: `ImageManipulator.manipulate(uri)`, then `crop` and `resize`, then `renderAsync()`, then `saveAsync({ format, compress })`; `manipulateAsync` is deprecated. The docs do not say that EXIF or GPS data is removed: this must be checked with a real picture before it is claimed.
Still open for this step: how the random file name is made (check the `expo-crypto` `randomUUID` docs first; the name must match `<own id>/<8 to 64 characters of a-z, 0-9 and dash>.jpg`) and whether to set the `cacheControl` option of the upload (see the findings above). Nothing is built yet.

## Profile picture, app build (8 Dec 2026)
- Owner decision: uploads set `cacheControl` to 60 seconds (1 minute), not the library default of 1 hour. How long a removed picture stays loadable has not been measured with this setting.
- The file name is `randomUUID()` from `expo-crypto`, lower-cased (iOS makes upper-case ids). File bytes are read with `expo-file-system` on Android and iOS and with `fetch` on web (`src/lib/read-bytes.native.ts` and `read-bytes.ts`).
- The helper is `src/features/auth/avatar-api.ts` (commit 86fa808). No upload from the app has been run yet.
- Not checked: the approved design says a successful password reset leaves the person signed in on the tabs, but the owner reported landing on the log-in screen. Whether the person is signed in there is unknown.

## Profile picture, app part built (8 Dec 2026)
- Built as approved. The owner reported all seven Android checks good.
- Choices made by Claude while building: Save changes is disabled while a picture uploads or is removed; the badge has a solid light blue fill with a 3 px gap in the screen color so it stays readable over a photo; the new picture is downloaded before it replaces the old one.
- `expo-image` keeps a copy of downloaded pictures on the viewing device. The 1 minute cache setting does not control that copy (not tested).
- Verified afterwards, see the section "Profile picture verification and privacy text" below. Still untested: iOS.

## Profile picture verification and privacy text (8 Dec 2026)
- Findings: a picture saved from a real GPS photo has no EXIF or XMP segment on Android and on web (checked by reading the JPEG segments of the public file), is exactly 512 by 512 and well under 1 MB (49.8 KB and 18.8 KB). Old files are deleted in Storage after a replace and after Remove photo (checked by hand in the dashboard). iOS is untested.
- Owner decision: `LEGAL_VERSION` is bumped to `2026-12-08-draft` with the Privacy Policy edit. Claude also moved the draft date to 8 December 2026 so the shown date matches the version.
- Wording written by Claude and read by the owner on screen (commit 66b09ef): pictures are stored in a public location and anyone with the exact address can open one; a picture is kept until replaced, removed or the account is deleted; a deleted picture can stay available at its old address briefly because of caching and on devices that already showed it; the account deletion sentence says the picture is deleted.
- Claude notes: (1) the policy now promises that account deletion removes the picture, so the account deletion build must remove the avatar file through the Storage API with the service role. (2) The policy does not claim that photo metadata is removed; add that line only after iOS is checked. (3) The web check also covered the Profile tab and Edit profile; Settings and the unconfirmed log-in redirect are still untested on web.

## Phase 3 plan (8 Dec 2026, PROPOSED by Claude, nothing approved)
- Source: PRD section 4 (Communities) and section 14. Scope from the ROADMAP: communities, membership, invitations, ownership transfer.
- Contradiction to settle first: invitations and ownership transfer need in-app notifications, which the ROADMAP places in Phase 4. Options: (A) community core in Phase 3, invitations and ownership transfer right after the Phase 4 notifications (recommended); (B) a minimal notifications table inside Phase 3; (C) swap Phases 3 and 4.
- Proposed tables: `communities` (id, owner_id, name, description, membership_type `open` or `approval`, avatar_path, created_at, updated_at) and `community_members` (community_id, user_id, status `member` or `pending`, created_at). Later: `community_invitations` and `community_ownership_transfers`. Every table follows the security pattern in `docs/ARCHITECTURE.md`; reads for authenticated only.
- Proposed privileged functions (security definer, fixed search_path): create community, update settings, join, cancel request, approve or decline request, leave (the owner cannot leave without handing over), remove member (owner only), delete community (owner only; before Phase 5 it removes only the community and its members).
- Account deletion design applies: deletion is blocked while the person owns a community; memberships of a non-owner are removed. The timing of adding this rule is an open question.
- Proposed slices: 3a database, 3b hosted push, 3c screens (list, discovery, detail, create, edit), 3d membership flows, 3e invitations and ownership transfer (after the notifications decision), 3f picture, shareable link, QR (needs a community images bucket decision and a link scheme decision; there is no domain yet).
- Questions to ask the owner one at a time: (1) the notifications dependency; (2) community fields and name rules, because the PRD gives no field list; (3) who can see the member list; (4) whether the owner also has a member row (recommended yes); (5) what happens to pending requests when approval changes to open; (6) the account deletion hook timing.

## Phase 3 decisions (8 Dec 2026, handoff 21, answered by the owner)
- Order (option A): the community core (communities, membership, member list, settings) is built in Phase 3. Invitations and ownership transfer are built right after the Phase 4 notifications, as slice 3e. No notifications table is added in Phase 3.
- Names: unique ignoring upper and lower case; 3 to 50 characters after trimming; letters in any language, digits, spaces and the symbols . , ' & - _ ! only; runs of spaces collapse to one. The description is optional, up to 300 characters.
- Member list: any logged-in user can see the member list and pending join requests (anon sees nothing). The owner said this may change later; it is one read policy on `community_members`, so a later change is a small migration.
- The owner also has a `community_members` row (status `member`), created in the same function that creates the community. The owner is identified by `communities.owner_id`.
- When the owner changes membership from approval to open, all pending requests become members at once.
- Account deletion: the Phase 3 migration adds a tested helper that implements the approved rule (blocked while the person owns a community; a non-owner's memberships are removed), with its pgTAP test in the same migration. The avatar-file deletion promise from the Privacy Policy stays with the account deletion build.
- Not decided yet: the community picture bucket and the link scheme (slice 3f), and the exact screens (mockups first).
