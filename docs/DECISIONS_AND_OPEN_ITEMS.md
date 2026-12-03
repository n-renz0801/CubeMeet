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
