# Implementation status

Last updated: 3 Dec 2026
Last commit before handoff 02: 236b877 (the handoff commit comes after it)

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
- Baseline security migration `supabase/migrations/20261203024040_baseline_security.sql` (new tables and sequences in public start with no anon or authenticated privileges) and guard test `supabase/tests/baseline_security.test.sql` (3 checks, passing). Applied to the LOCAL database only
- Generated database types in `src/types/database.types.ts` (ignored by Prettier); the Supabase client is typed with `createClient<Database>`
- Table security pattern and local database workflow documented in `docs/ARCHITECTURE.md`

## Done (Phase 2 so far)
- Phase 2 plan approved; decisions recorded in `docs/DECISIONS_AND_OPEN_ITEMS.md`
- `profiles` migration with sign-up trigger, RLS and pgTAP tests (local only); 27 database tests pass; types regenerated
- Local auth settings in `supabase/config.jsonc` (CLI v3 uses config.jsonc): password minimum 8 with upper, lower and digit; email confirmations on
- Login Edge Function `supabase/functions/login`: username or email, generic errors, 500 ms minimum failure delay; tested locally
- Auth session provider, signed-out Profile tab, shared Button and BackHeader, `(auth)` routes with temporary login and sign-up stub screens

## In progress
- Nothing. See `docs/handoffs/handoff-03.md` for the state at handoff.

## Next step: Phase 2 (Authentication and profiles), in this order
1. Hosted setup (brought forward 7 Dec 2026): push the baseline and profiles migrations, deploy the login function, apply the password rules to hosted Auth, keep email confirmation off until SMTP is set up, enable IP forwarding, re-run the login checks against hosted
2. Decide secure session storage, then the real log-in screen (Option A, recovery link placement 1) wired to the login Edge Function
3. Help screen, sign-up, verify-email, forgot-password, forgot-username, legal screens, SMTP provider, then email confirmation on
4. Profile and settings screens (edit display name and bio, sign out, account deletion design)
5. Profile picture upload with the avatars bucket (last; may move to the start of Phase 3)

## Pending
- Nothing is pushed to the hosted project yet: the baseline and profiles migrations and the login function exist only locally. This is step 1 above: `npx supabase db push --remote --dry-run` first, then the real push (check the v3 flags in the current docs first; if the CLI asks for the database password, the owner types it only in their own terminal)
- Session storage: `src/lib/supabase.ts` uses plain AsyncStorage; decide the secure storage pattern before the log-in screen goes live

## Known issues and unverified items
- Android emulator Medium_Phone shows a "Bluetooth keeps stopping" prompt and a flickering home wallpaper; both are emulator-only, unresolved (suggested: Graphics setting, the other AVD Medium_Phone_API_37.0, Wipe Data)
- iOS is untested. On iOS 26 and later the system draws the tab bar background, so `backgroundColor` on `NativeTabs` has no effect there
- The unread badge on the bell (blue) has not been seen on screen yet, because nothing passes `unreadCount`
- `supabase/.temp/rest-version` was moved aside so the local stack can start (see ARCHITECTURE.md); `supabase link` may bring it back
- `supabase_vector` container restarts on Windows; harmless
- Typed routes: after adding a new route, restart `npx expo start -c` so `tsc` knows it

## Not started
Phases 2 to 13 (see ROADMAP.md).
