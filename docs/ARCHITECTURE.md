# Architecture

## Overview
One Expo app (Android, iOS via web at first, web) talks directly to Supabase. There is no custom API server or background worker.

## Client
- Expo SDK 57, Expo Router (routes in `src/app/`), TypeScript strict
- NativeWind 4.2.6 / Tailwind 3.4.17, `global.css` imported in `src/app/_layout.tsx`
- Supabase client in `src/lib/supabase.ts` (AsyncStorage session, auto-refresh only while app is active)

## Backend (Supabase)
- Postgres for all data; migrations in `supabase/migrations/` via Supabase CLI v3 (`--remote` for the hosted project)
- Auth for accounts and sessions; Storage for images; Realtime only for live rankings, notifications, announcements
- RLS on every table; role checks via `security definer` helper functions (creator, organizer, participant, community owner/member)
- RPC functions for atomic operations: registration with capacity check, withdrawal/removal cascades, ownership transfer, round advancement, solve entry and recalculation, scramble assignment, conclusion
- WCA format calculations (Bo1/2/3, Mo3, Ao5, DNF/DNS, ties, competition ranking) implemented in SQL; results always derived from solves
- Deadline and capacity closing are computed at read time (no scheduled job needed)
- Edge Functions only for: image validation/optimisation, email, account deletion, scramble proxy

## Scrambles
- `scrambles` table with a unique constraint on the normalised scramble string, platform-wide and permanent
- Used scrambles are never deleted or returned to the reserve pool
- Hidden from participants by RLS until their attempt is eligible
- Source: pre-generated TNoodle output imported by organizers; a private service is deferred until a concrete need appears. TNoodle licence check is an open item.

## Planned folder structure
```
src/app/            routes only
src/features/       auth, profile, communities, cubemeet, registration, events, rounds,
                    solves, scrambles, results, notifications, friends
src/components/ui/  shared UI
src/lib/            supabase client, service-result, formatting, wca helpers
src/types/          generated database types
supabase/           migrations, functions, tests
docs/
```

## Known risks
- `security definer` functions bypass RLS: every one needs explicit permission checks and SQL tests
- Hidden-scramble protection must be enforced in the database
- Free-tier limits (pausing after inactivity, no automatic backups, limited auth emails)
- Account deletion must keep historical results as "Deleted User"
- Username-or-email login needs an enumeration-safe lookup
