# Roadmap

## Now: building the final design
Screen numbers and D numbers are those of `docs/SCREENS.md`. One step at a time, each in its own session; the owner tries it before the next starts. The database steps need the owner's yes for each migration.

| Step | What | Screens | Database |
|---|---|---|---|
| R1 (done) | Look: fonts, text sizes, corners, own icons, logo, app icon, splash | Foundations | none |
| R2 (done) | Shared parts: stage and sheet, floating pill, buttons, rows, switches, questions, empty and error states | Components, 9.12 to 9.14 | none |
| R3a (done) | Rounds and events that finish by themselves, who may fix times and see scrambles, with pgTAP tests | none | D1, D2, D5, D6, D13 |
| R3b (done) | Starting the next round, Undo, Keep or Swap, record marks, with pgTAP tests | none | D3, D4, D7, D8 |
| R4a (done) | The live page: events, rounds, the list, who goes on, the Rounds sheet | 4.1 to 4.18, 4.42 to 4.52 | none |
| R4b (done) | Entering times: scramble, timer, keypad, fixing a time | 4.19 to 4.41 | none |
| R5a (done) | The Cubemeet page, joining, starting and finishing it, Manage | 3.9 to 3.15, 3.17, 3.18, 5.1 to 5.7 | none |
| R5b (done) | People, registration, organizers, handing over, scrambles | 5.8 to 5.19 | none |
| R6 (done) | Making a Cubemeet | page 6 | none |
| R7a (done) | The list, and what visitors can read | 3.1 to 3.8, 3.16 | D9, D12 |
| R7b-1 (done) | Home as the fourth tab; the list moves to `/cubemeets`; stage, Waiting for you, Also live, Coming up | page 2 | D10, first part |
| R7b-2 (done) | Lately, People you met, turning the cube | 2.7, 2.18 to 2.24 | D10, Lately |
| R8a (done) | Getting in: the first screen, and everything on the badge | 1.1 to 1.5, 1.7 to 1.15 | none |
| R8b (done) | The intro, "Nice to meet you" and the outro into Home | 1.6, 10.1 to 10.10 | none |
| R9a (done) | Communities: the list, search and the page | 7.1 to 7.8, 7.10 | none |
| R9b (done) | Communities: records, members, inviting | 7.9, 7.11, 7.12 | none |
| R9c (done) | Communities: new, edit, Manage, who can join, hand over, delete | 7.13 to 7.18 | D14 |
| R10 (done) | Profile and friends | page 8 | D11 |
| R11 (done) | Settings and notifications | 9.1 to 9.11 | none |
| R12 (done, except iOS, a real phone and a real screen reader) | Checks: 360 and 320 wide, large text, reduced motion, screen readers, iOS, a real phone | 10.18 to 10.32 | none |
| R13 (done, approved 30 Dec 2026) | Figma page "Final 11": kinds, private, links, times in order | page 11 | none |
| R14 (built 30 Dec 2026) | Times in order | 11.25, 11.26 | D15 |
| R15 (built 30 Dec 2026) | Competitive and Casual | 11.1, 11.4 to 11.14 | D16 |
| R16 (built 30 Dec 2026) | Private Cubemeets and communities | 11.1 to 11.8, 11.18, 11.19, 11.22 to 11.24, 11.27 | D17 |
| R17 (built 31 Dec 2026) | Links, QR code and sharing | 11.13, 11.15 to 11.17, 11.20, 11.21, 11.24 | D18 |
| R18 (online 31 Dec 2026) | The web version online (free Expo address), last checks | none | none |
| R19 (built 31 Dec 2026) | Faster tabs | none | none |
| R20 (online since 31 Dec 2026; two tests left) | Updates by themselves, "New version" notice, one new APK, one lasting download link | a new page first | none |
| R21 (online since 31 Dec 2026; test on a phone left) | Three phone notifications: event ended, Cubemeet started, new public Cubemeet (at most 4 a day) | drawn with R20 | D19 |
| R22 (online since 31 Dec 2026) | Round 1 lists everyone by itself, latecomers too | none | D20 |
| R23 (built, online) | Inviting people to a Cubemeet or to one event | a new page first | D21 |
| R24 (built 31 Dec 2026, waits for APK 1.2.0) | Sharing the result of an event as a picture | page "Result image" | none |

R20 to R23 were approved by the owner on 31 Dec 2026. The details are in `docs/plan-r20-r23.md`.

R3 comes before R4 because the page depends on rounds finishing by themselves. Steps with a and b are too large for one session. Every session ends with checks, the docs, and a new handoff that names the next step.

## Phases 0 to 13 (built, except where the PRD moved a part to section 21)

Order is based on dependencies and may be adjusted; changes go in `DECISIONS_AND_OPEN_ITEMS.md`.

- Phase 0: Architecture proposal and docs skeleton
- Phase 1: Foundation (Expo, Router, NativeWind, Supabase client, env, migrations, base RLS, basic navigation and layout)
- Phase 2: Authentication and profiles (sign-up, email verification, username/email login, sessions, account deletion design)
- Phase 3: Communities, membership, invitations, ownership transfer
- Phase 4: Friends, global user search, notifications
- Phase 5: Cubemeet creation (drafts), roles, details, sharing, QR, cover images
- Phase 6: Registration and participant lists, capacity, deadlines
- Phase 7: Events and rounds, statuses, End Event
- Phase 8: Solve entry, timer, WCA calculations (after rule verification), results and rankings
- Phase 9: Qualification and advancement
- Phase 10: Disputes, announcements, Activity History
- Phase 11: Scrambles (cubing.js on the phone)
- Phase 12: PRs, CRs, profile statistics, post-conclusion correction (if approved)
- Phase 13: Exports (PDF, CSV, PNG), help, feedback, accessibility, final platform testing
