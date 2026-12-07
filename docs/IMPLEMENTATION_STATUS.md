# Implementation status

Last updated: 7 Dec 2026
Last commit before handoff 09: 5f65d26 (the handoff commit comes after it). Verify-email screen: 2bc2989. Sign out: bbb6fb3. Password redesign: 8202423 and 31285fa. Earlier, the last commit before handoff 08 was 16ce393. Sign-up screen code: 7880453. Password checklist: 403ec96. Types regenerated: f67a0c2

## Done (Phase 0 and Phase 1)
- Expo SDK 57 app, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase client (connection verified, HTTP 200), Supabase CLI 3.5.0 linked to the hosted project (Singapore)
- ESLint and Prettier configured; format:check, `npx expo lint` and `npx tsc --noEmit` pass
- Documentation set: CLAUDE.md, README.md, docs/ (PRD sections 1 to 20, ARCHITECTURE, ROADMAP, IMPLEMENTATION_STATUS, DECISIONS_AND_OPEN_ITEMS, RECOVERY with handoff protocol)
- `src/` structure: `features/`, `components/ui/`, `lib/`, `types/`
- Base navigation: root Stack in `src/app/_layout.tsx` declares `(tabs)` first, then `notifications`; four native tabs (Home, Cubemeets, Communities, Profile) in `src/app/(tabs)/_layout.tsx` using `expo-router/unstable-native-tabs`; shared `ScreenHeader` with a notification bell (`src/components/ui/screen-header.tsx`); placeholder screens and a `notifications` route
- Sticker fonts installed and loaded in `src/app/_layout.tsx` with `useFonts`; the splash screen is held until fonts load (or fail)
- Sticker tokens in `tailwind.config.js`: primitive colors (`cube-*`), semantic colors (`primary`, `on-primary`, `ink`, `surface`, `card`, `status-ongoing`, `status-warning`, `penalty-plus2`, `penalty-dnf`) and one font-family utility per weight (`font-heading`, `font-heading-semibold`, `font-heading-extrabold`, `font-body`, `font-body-medium`, `font-body-semibold`, `font-body-bold`)
- `ScreenHeader` restyled to the Sticker flat header; tab bar restyled through `NativeTabs` props (white bar, ink icons and labels, primary blue for the selected tab, light blue indicator on Android, Instrument Sans semibold labels)
- Owner confirmed on the Android emulator (3 Dec 2026): all tabs and the bell work, the app loads with the typed Supabase client, the restyled header and tab bar look right
- Web check done (3 Dec 2026): the app loads, header and bell fine, tabs switch; the four tabs appear at the TOP on web (open item 10)
- Local Supabase stack works (Docker Desktop, `npx supabase start`); `npx supabase test db` works
- Baseline security migration `supabase/migrations/20261203024040_baseline_security.sql` (new tables and sequences in public start with no anon or authenticated privileges) and guard test `supabase/tests/baseline_security.test.sql` (3 checks, passing). Applied to local and hosted
- Generated database types in `src/types/database.types.ts` (ignored by Prettier); the Supabase client is typed with `createClient<Database>`
- Table security pattern and local database workflow documented in `docs/ARCHITECTURE.md`

## Done (Phase 2 so far)
- Phase 2 plan approved; decisions recorded in `docs/DECISIONS_AND_OPEN_ITEMS.md`
- `profiles` migration with sign-up trigger, RLS and pgTAP tests; 27 database tests passed at handoff 03; types regenerated; applied to local and hosted
- Follow-up migration `supabase/migrations/20261207040032_service_role_access.sql` (explicit read access to profiles for service_role) with test `supabase/tests/service_role_access.test.sql`; applied to local and hosted
- Local auth settings in `supabase/config.jsonc` (CLI v3 uses config.jsonc): password minimum 8 with upper, lower and digit; email confirmations on
- Login Edge Function `supabase/functions/login`: username or email, generic errors, 500 ms minimum failure delay; tested locally and on hosted
- Auth session provider, signed-out Profile tab, shared Button and BackHeader, `(auth)` routes with temporary login and sign-up stub screens
- Hosted setup done (7 Dec 2026): the three migrations are in the hosted migration history and profiles has RLS on; login function deployed; hosted password rules set (minimum 8, upper, lower and digit; weak passwords are rejected with weak_password); IP address forwarding on; email confirmation OFF on hosted until the SMTP provider is set up
- Hosted login checks passed (7 Dec 2026): identical generic 401 body for wrong password, unknown username and unknown email; median failure time for real and unknown accounts within about 45 ms (repeated and alternated calls); success by username and by email returns a session. The check scripts live in the temp folder, not in the repo
- Secure session storage (7 Dec 2026, commit f8baff1): on Android and iOS the session is AES-256 encrypted in AsyncStorage with the key in SecureStore, on web the browser localStorage is used; files `src/lib/auth-storage.native.ts`, `src/lib/auth-storage.ts`, `src/lib/supabase.ts`; Android and web load fine, tsc and lint pass
- Log-in screen (7 Dec 2026, commit 547e7eb): `src/app/(auth)/login.tsx`, `src/features/auth/login-api.ts` (calls the login function, then `setSession`), shared `TextField` and `FormError`, temporary `src/app/(auth)/help.tsx`; error color token `error` added; checked on Android and web with empty fields and a wrong password (a successful log-in is not tested yet: no test account on hosted)
- Real log-in verified on Android (7 Dec 2026): hosted test account created with a temp-folder script; log-in by username and by email both work, the screen returns to the tabs, and the session survives fully closing and reopening the app. The Profile tab still shows the placeholder "Your profile and settings will appear here" because the signed-in view is not built yet. A correct password succeeds, so the gateway-401 doubt is settled. Still untested: iOS
- Help screen (7 Dec 2026, commit cae4f04): `src/app/(auth)/help.tsx` with the two bordered rows, plus TEMPORARY stubs `forgot-password.tsx` and `forgot-username.tsx` in the same folder; tsc and lint pass, checked on Android and web
- Sign-up failure findings (7 Dec 2026, hosted): a taken username, an invalid username and a missing display name all return HTTP 500 with no usable body; an existing email returns 422 user_already_exists; a missing terms_version returns the trigger message. Auth gives no field-level reason, so the sign-up screen needs its own username check
- Migration `supabase/migrations/20261207052334_username_available.sql` (function `public.username_available(candidate text)`, security definer, execute for anon and authenticated only) with test `supabase/tests/username_available.test.sql`; applied to the LOCAL stack only; 4 test files, 40 tests pass (committed as "feat: add username_available for the sign-up screen")
- `username_available` pushed to HOSTED (7 Dec 2026): dry run listed only that migration, the real push applied it, and `migration list --remote` shows all four migrations matching local and remote. Types regenerated (commit f67a0c2) and `npx tsc --noEmit` passes. Hosted check with a temp-folder script (POST /rest/v1/rpc/username_available, apikey header only): free name true; testcuber0801 false (also in upper case); too short false; invalid characters false
- Sign-up screen (7 Dec 2026): `src/app/(auth)/sign-up.tsx` replaces the stub; logic in `src/features/auth/sign-up-api.ts` (device checks that mirror the database, `username_available` call, `supabase.auth.signUp` with `username`, `display_name` and `terms_version` `draft-1`, error mapping); new shared `CheckboxField` in `src/components/ui/checkbox-field.tsx`; `TextField` gained `success` and `hint` props; new `success` color token (`#17803D`) in `tailwind.config.js`; TEMPORARY stubs `src/app/legal/terms.tsx` and `privacy.tsx`. The username is checked while typing (400 ms pause). Checked on web with every error state, the Terms and Privacy links and a real hosted sign-up (signed in, back on the tabs); tsc and lint pass. Android and iOS untested
- Sign-up checks and password checklist (7 Dec 2026, commit 403ec96): sign-up with an EXISTING email on hosted returns 422 `user_already_exists` (checked with a temp-folder script, no account created), which the screen maps to the email message. The sign-up screen was checked on Android (layout with the keyboard, username states, Terms and Privacy stubs and Back keeping the input, the unticked checkbox error). The password hint line was replaced by a live checklist of four rules (`src/components/ui/rule-checklist.tsx`, rules in `PASSWORD_RULES` in `src/features/auth/sign-up-api.ts`, also used by `validatePassword`); when every rule is met the checklist and its title disappear and one green line "Password meets all requirements" shows with a green border. Checked on the device by the owner; tsc and lint pass. `PASSWORD_HINT` is now unused but still exported

- Password field redesign (7 Dec 2026, commits 8202423 and 31285fa): the checklist has no title and shows the four rules in two columns with short labels (`8+ characters`, `Uppercase letter`, `Lowercase letter`, `Number`), falling back to one column at a font scale of 1.3 or more. Unmet rule: gray outline circle and gray text; met rule: green check and green medium-weight text. After a FAILED submit with a non-empty weak password, no sentence is shown: the unmet rules turn red with an alert icon and the field border turns red (new `invalid` prop on `TextField`: red border, no message line; state `passwordSubmitFailed` in `sign-up.tsx`, cleared when the person types). An empty password shows only `Enter a password.` and the grid stays gray. `validatePassword` now only checks for empty and the new `passwordMeetsRules` covers the rules; `PASSWORD_HINT` is removed. Checked on Android by the owner; tsc, expo lint and Prettier pass. iOS untested

- Minimal sign out (7 Dec 2026, commit bbb6fb3): the Profile tab shows a signed-in view (`src/features/auth/signed-in-profile.tsx`, helpers in `src/features/auth/profile-api.ts`): avatar placeholder, display name and `@username` from the person's own `profiles` row, and a Log out button that calls `supabase.auth.signOut({ scope: "local" })` (this device only). States: loading placeholders, a failed-load line with "Try again", a failed-log-out line. `src/app/(tabs)/profile.tsx` now picks the signed-in or signed-out body. Checked on Android by the owner (log out, log in again). iOS untested. Settings, editing and "sign out other sessions" stay in Phase 2 step 4
- Verify-email screen with a confirmation CODE (7 Dec 2026, commit "feat: verify-email screen with a confirmation code"): `src/app/(auth)/verify-email.tsx` (one code field, numeric keyboard and autofill, Verify email button, Resend button with a 60 s cooldown, "Use a different email" link, a message when opened without an email), `src/features/auth/verify-email-api.ts` (`verifySignupCode` uses `verifyOtp` with `type: "email"`, `resendSignupCode` uses `resend` with `type: "signup"`, `OTP_LENGTH` 6), email template `supabase/templates/confirmation.html` (shows the code). The sign-up screen now goes to `/verify-email` with the address when email confirmation is on, and the temporary "Check your email" panel is gone. `Button` has a new `disabled` prop. Checked on web (empty and short code, digits only, wrong code, countdown, no email). NOT testable yet: a real code, because hosted has email confirmation off. The local template setting, the hosted template and the SMTP provider are still to do

## In progress
- Nothing. See `docs/handoffs/handoff-09.md` for the state at handoff.

## Next step: Phase 2 (Authentication and profiles), in this order
1. Hosted setup: DONE on 7 Dec 2026 (see Done above)
2. Secure session storage and the log-in screen: DONE and VERIFIED on 7 Dec 2026 (commits f8baff1 and 547e7eb); a real log-in works (see Done)
3. Help screen: DONE (commit cae4f04). username_available is on hosted and the types are regenerated (DONE). sign-up screen DONE (commit 7880453, checked on web and Android; iOS untested), password checklist DONE (commit 403ec96). Still to do in this step, in order: forgot-password with a code (design approved, see DECISIONS; the temporary stub exists), legal screens, SMTP provider with the hosted and local email templates, forgot-username (needs the SMTP provider; the temporary stub exists), then email confirmation on
4. Profile and settings screens (edit display name and bio, sign out, account deletion design)
5. Profile picture upload with the avatars bucket (last; may move to the start of Phase 3)

## Pending
- Email confirmation is OFF on the hosted project until the SMTP provider is set up; turn it on before the app is shared
- profiles deliberately has NO foreign key to the auth users table (confirmed 7 Dec 2026 by reading the whole migration), so deleting an auth user leaves the profile row behind. Account deletion is a soft delete done by one privileged function (clear username, set deleted_at, anonymize, then delete the auth user), built later
- Second test account `signup_check_1` exists on hosted (created 7 Dec 2026 through the sign-up screen). Delete its auth user and its leftover profile row before the app is shared, together with testcuber0801 below
- Test account testcuber0801 exists on hosted (created 7 Dec 2026, kept for testing the signed-in Profile screens). Before the app is shared, delete the auth user and its leftover profile row

## Known issues and unverified items
- Android emulator Medium_Phone shows a "Bluetooth keeps stopping" prompt and a flickering home wallpaper; both are emulator-only, unresolved (suggested: Graphics setting, the other AVD Medium_Phone_API_37.0, Wipe Data)
- iOS is untested. On iOS 26 and later the system draws the tab bar background, so `backgroundColor` on `NativeTabs` has no effect there
- The unread badge on the bell (blue) has not been seen on screen yet, because nothing passes `unreadCount`
- `supabase/.temp/rest-version` was moved aside so the local stack can start (see ARCHITECTURE.md); `supabase link` may bring it back
- `supabase_vector` container restarts on Windows; harmless
- The first hosted CLI call can fail with `TransportError` (seen on 7 Dec 2026 with `db push --dry-run`, nothing was changed); running the same command again worked
- `supabase gen types` prints a hint to format the output with oxfmt; ignore it, the generated file is excluded from Prettier on purpose
- `/legal/terms` and `/legal/privacy` are TEMPORARY "coming soon" stubs
- Sign out is minimal (Log out on the Profile tab, this device only). Other-sessions sign out and settings come in Phase 2 step 4
- Typed routes: after adding a new route, restart `npx expo start -c` so `tsc` knows it

## Not started
Phases 2 to 13 (see ROADMAP.md).
