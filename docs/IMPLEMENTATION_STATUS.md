# Implementation status

Last updated: 3 Dec 2026

## Done (Phase 0 and most of Phase 1)
- Expo SDK 57 app, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase client (connection verified, HTTP 200), Supabase CLI 3.5.0 linked to the hosted project (Singapore)
- ESLint and Prettier configured; format:check, `npx expo lint` and `npx tsc --noEmit` pass
- Documentation set committed: CLAUDE.md, README.md, docs/ (PRD sections 1 to 20, ARCHITECTURE, ROADMAP, IMPLEMENTATION_STATUS, DECISIONS_AND_OPEN_ITEMS, RECOVERY with handoff protocol)
- `src/` structure: `features/`, `components/ui/`, `lib/`, `types/`
- Base navigation: root Stack in `src/app/_layout.tsx` declares `(tabs)` first, then `notifications`; four native tabs (Home, Cubemeets, Communities, Profile) in `src/app/(tabs)/_layout.tsx` using `expo-router/unstable-native-tabs`; shared `ScreenHeader` with a notification bell (`src/components/ui/screen-header.tsx`); placeholder screens and a `notifications` route; tested on the Android emulator (all tabs and the bell work)
- Sticker fonts installed and loaded in `src/app/_layout.tsx` with `useFonts`; the splash screen is held until fonts load (or fail)
- Sticker tokens in `tailwind.config.js`: primitive colors (`cube-*`), semantic colors (`primary`, `on-primary`, `ink`, `surface`, `card`, `status-ongoing`, `status-warning`, `penalty-plus2`, `penalty-dnf`) and one font-family utility per weight (`font-heading`, `font-heading-semibold`, `font-heading-extrabold`, `font-body`, `font-body-medium`, `font-body-semibold`, `font-body-bold`)
- `ScreenHeader` restyled to the Sticker flat header (owner confirmed on the emulator)
- Tab bar restyled through `NativeTabs` props (white bar, ink icons and labels, primary blue for the selected tab, light blue indicator on Android, Instrument Sans semibold labels); typecheck and lint pass
- Owner confirmed on the Android emulator (3 Dec 2026): the app loads with the typed Supabase client and the restyled tab bar looks right
- Local Supabase stack works (Docker Desktop, `npx supabase start`); `npx supabase test db` works
- Baseline security migration `supabase/migrations/20261203024040_baseline_security.sql` (new tables and sequences in public start with no anon or authenticated privileges) and guard test `supabase/tests/baseline_security.test.sql` (3 checks, passing). Applied to the LOCAL database only
- Generated database types in `src/types/database.types.ts` (ignored by Prettier) and the Supabase client is typed with `createClient<Database>`
- Table security pattern and local database workflow documented in `docs/ARCHITECTURE.md`

## In progress
- Nothing.

## Pending in Phase 1
- Web check: done on 3 Dec 2026 (see Known issues)
- Decide when to push the baseline migration to the hosted project (`npx supabase db push --remote`); it is NOT applied there yet

## Known issues and unverified items
- Android emulator Medium_Phone shows a "Bluetooth keeps stopping" prompt and a flickering home wallpaper; both are emulator-only, unresolved (suggested: Graphics setting, the other AVD Medium_Phone_API_37.0, Wipe Data)
- Web works (owner confirmed on 3 Dec 2026: loads, header and bell fine, tabs switch). On web the four tabs appear at the TOP of the screen, not at the bottom as on Android; see open item 10. iOS is untested. On iOS 26 and later the system draws the tab bar background, so `backgroundColor` on `NativeTabs` has no effect there
- The unread badge on the bell (blue) has not been seen on screen yet, because nothing passes `unreadCount`
- `supabase/.temp/rest-version` was moved aside so the local stack can start (see ARCHITECTURE.md); `supabase link` may bring it back
- `supabase_vector` container restarts on Windows; harmless
- Typed routes: after adding a new route, restart `npx expo start -c` so `tsc` knows it

## Not started
Phases 2 to 13 (see ROADMAP.md).