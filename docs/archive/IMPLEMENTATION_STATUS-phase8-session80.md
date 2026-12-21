# Phase 8 status lines folded in session 80

- Phase 8 slice 8a DATABASE (session 77): migration `20261221220000_round_entries_solves.sql` (format `bo5`; tables `cubemeet_round_entries` and `cubemeet_solves`; triggers that put everyone registered for an event into round 1; `save_solve`, `delete_solve`, `add_round_entry`, `remove_round_entry`; helper `cubemeet_format_attempts`; cascades delete entries and solves, so the older removal functions needed no change; 123 new pgTAP tests, 1216 in all), on hosted, types regenerated. No client yet. Plan and rules: decisions section 9, bullet "Phase 8 plan". Next: the 8b line below, then 8c screens.

- Phase 8 slice 8b results (session 77): `list_round_results`, migration `20261221230000` (50 pgTAP tests, 1266 in all); pushed to hosted and types regenerated in session 78 (`a461deb`).

- Phase 8 slice 8c, parts 1 and 2 (session 78): Round screen with ranked results (`/cubemeet-round?id=&round=`, `b1b2d6e`) and the solve entry sheet (`entry-sheet.tsx`, `solves-api.ts`, `5881e08`). `tsc` and lint clean; Android emulator reported "all good". iOS, web and a participant who is not an organizer not checked.

- Phase 8 slice 8c, rest (session 79): add and remove people in a round (`7b0bcd7`: `round-entries-api.ts`, `add-people-sheet.tsx`, Remove from round in the entry sheet), live updates (`70948cb`: migration `20261221233000` adds `cubemeet_solves` and `cubemeet_round_entries` to the `supabase_realtime` publication, on hosted; hook `round-live.ts`), event podium (`658789e`: `podium-card.tsx` on the Rounds screen of an ended event). `tsc` and lint clean. Android emulator: add and remove people and the podium "all good". NOT checked: live updates (skipped by the owner, on any platform), iOS, web, a participant who is not an organizer.

- Phase 8 slice 8d, part 1 (session 79): migration `20261221235000_reset_solves.sql` (`reset_person_solves`, `reset_round_solves`), applied on the LOCAL database only, NO pgTAP tests yet, NOT on hosted, types not regenerated. No client yet.
