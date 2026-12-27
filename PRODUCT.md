# Product

<!-- impeccable:product-schema 1 -->

Product truth for design work. Full requirements: `docs/PRD.md`. The final screens and how they map to the code: `docs/SCREENS.md`.

## Platform

adaptive

## Users

Speedcubers who organize or compete in Cubemeets (competitions and meetups). Organizers and competitors matter equally (owner, 26 Dec 2026): an organizer often competes too, so neither side wins by default.

- Competitors join, pick events, enter solves (their own and each other's) and follow results.
- Organizers (one creator plus the organizers they appoint) set up events and rounds, start rounds, decide who goes on, manage people and correct results.
- Secondary: cubers browsing communities and Cubemeets to join, including signed-out visitors.

## Product Purpose

CubeMeet organizes speedcubing competitions and meetups on Android, iOS and web from one Expo codebase, with shared accounts, communities, Cubemeets, results and records.

## Positioning

Everything in one app: registration, rounds, scrambles, timing, live results and records, with no separate tools (owner, 26 Dec 2026).

## Operating Context

- During an Ongoing Cubemeet, people enter solves and read live results while rounds run.
- Before it, the creator adds details, then events with their rounds, then reviews. Participants register and pick events.
- After it, the Cubemeet is read-only and its results feed records and statistics.

## Capabilities and Constraints

- Statuses are Upcoming, Ongoing and Concluded for a Cubemeet; Upcoming, Ongoing and Completed for a round. People start and finish a Cubemeet; a round finishes by itself with its last time, and an event with its last round. Dates never change a status. Finishing a Cubemeet is permanent. People read "live" and "finished".
- Cubemeet roles are Creator, Organizer and Participant. Community roles are separate.
- Events: the 17 WCA events plus FTO.
- Results and rankings are computed from solves in the database.
- Scrambles are generated on the phone, or tapped or pasted in. Used scrambles are never reused.
- Stack: Expo SDK 57, Expo Router, NativeWind 4, Supabase.
- Future features (PRD section 21) are not to be designed as if they exist.

## Brand Commitments

The product name is CubeMeet; an event is a "Cubemeet". Decided by the owner on 27 Dec 2026: the "Arena" look, the logo "Hand in hand" (cleaned up), the tagline "From cube to community.", Red Hat Display with Figtree, primary `#1B3FB8` and accent `#3E6CF0`, four tabs in a floating pill. Details in `docs/SCREENS.md`.

## Evidence on Hand

No testimonials, usage numbers or press in the repository. Do not invent any.

## Product Principles

- Serve organizing and competing equally; do not bury one behind the other.
- Keep the whole Cubemeet in the app, so nobody needs a separate tool.
- Stay comprehensive but intuitive; avoid unnecessary complexity and roles.
