# Implementation status

Last updated: 3 Dec 2026

## Done (Phase 0 and most of Phase 1)
- Expo SDK 57 app, NativeWind 4.2.6 + Tailwind 3.4.17, Supabase client (connection verified, HTTP 200), Supabase CLI 3.5.0 linked to the hosted project (Singapore)
- ESLint and Prettier configured; format:check, `npx expo lint` and `npx tsc --noEmit` pass
- Documentation set committed: CLAUDE.md, README.md, docs/ (PRD sections 1 to 20, ARCHITECTURE, ROADMAP, IMPLEMENTATION_STATUS, DECISIONS_AND_OPEN_ITEMS, RECOVERY with handoff protocol)
- `src/` structure: `features/`, `components/ui/`, `lib/`, `types/`
- Base navigation: root Stack in `src/app/_layout.tsx` declares `(tabs)` first, then `notifications`; four native tabs (Home, Cubemeets, Communities, Profile) in `src/app/(tabs)/_layout.tsx` using `expo-router/unstable-native-tabs`; shared `ScreenHeader` with a notification bell (`src/components/ui/screen-header.tsx`); placeholder screens and a `notifications` route; tested on the Android emulator (all tabs and the bell work)
- Design direction chosen: Sticker (see DECISIONS_AND_OPEN_ITEMS.md)

## In progress
- Step 26: installing the Sticker fonts (`npx expo install expo-font @expo-google-fonts/bricolage-grotesque @expo-google-fonts/instrument-sans`). The result was not reported; verify with `dir node_modules\@expo-google-fonts` and `git status --short`.

## Pending in Phase 1
- Sticker tokens in `tailwind.config.js` (primitive, semantic, status colors) and font loading in the root layout with the splash screen held until fonts load
- Restyle `ScreenHeader` and the tab bar to Sticker
- First migration and the base RLS pattern with SQL tests (explain the RLS pattern before writing SQL)
- Generated database types
- Web check (`npx expo start --web`)

## Known issues and unverified items
- Android emulator Medium_Phone shows a "Bluetooth keeps stopping" prompt and a flickering home wallpaper; both are emulator-only, unresolved (suggested: Graphics setting, the other AVD Medium_Phone_API_37.0, Wipe Data)
- iOS and web are untested
- The owner has not yet reported how the tab bar looks compared to PisoPulse
- Typed routes: after adding a new route, restart `npx expo start -c` so `tsc` knows it

## Not started
Phases 2 to 13 (see ROADMAP.md).