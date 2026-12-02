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
6. Exact account deletion and historical record retention behaviour
7. Remaining permission edge cases (creator, organizer, participant, logged-in non-participant, logged-out visitor)
8. Remaining round/qualification interactions (manual overrides, recalculation after confirmed advancement)

## Deferred features (do not implement initially)
Cubemeet discussion boards; participant chat; Cubemeet activity feed; friend activity feed; push notifications; Google sign-in; dark mode; additional languages; announcement image attachments; guided onboarding; custom events; advanced analytics; advanced discovery filters; account deactivation; image galleries; QR customization; advanced image editing; external Stackmat integration; custom solve formats.

## Known environment notes
- The Android emulator sometimes shows "Bluetooth keeps stopping" even after a cold boot; it is an emulator system-app crash, not an app issue.
- 6 npm audit vulnerabilities exist from the Expo template; review before any release, never run `npm audit fix --force`.
