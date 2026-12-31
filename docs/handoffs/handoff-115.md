# CubeMeet handoff 115 (31 Dec 2026): R22 is online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R22 are online, R23 (invitations) is approved.

## Read first
1. `CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`
2. Done 31 Dec 2026: small update to 1.1.0 (Android, group `dd2feb64`) and the web deploy. Not yet seen arriving on a phone. An app without the update only gets "Couldn't save" when it adds or removes someone in Round 1.

## State of R22
- Database D20: `supabase/migrations/20261231150000_round_one_by_itself.sql`, on local and hosted. 2169 tests pass.
- Beyond the plan, because someone joining during Round 2 got stuck without it: an entry can have the source `late`; Home shows them "Enter my times"; the live page opens on Round 1; the Keep, Swap or Add card waits for their last time; someone removed and back starts without old advancement choices.
- App: `live/live-cubemeet.tsx`, `entry/entry-sheet.tsx`, `live/my-scrambles-sheet.tsx`, `round-results-api.ts`, `use-round.ts`.
- Seen on the web (375 wide) and the Android emulator. Top %, everyone advancing and Swap on the web only.
- Someone removed while registration is closed cannot pick the event again until R23.

## FIRST
`git status; git log --oneline -5`. R22 is commit `5cd981e`, pushed.

## Next, each with Renz's yes, in this order
1. Done: commit, push and hosted migration D20 (31 Dec 2026).
2. Done 31 Dec 2026: small update to 1.1.0 (Android, group `dd2feb64`) and the web deploy. Not yet seen arriving on a phone. An app without the update only gets "Couldn't save" when it adds or removes someone in Round 1.
3. POSTPONED by Renz: a real phone notification (R21), steps in `handoff-114.md` point 6.
4. Still open from R20: Android's install window with a newer APK, the merge into `main`.
Then R23. Drawn on 31 Dec 2026: [Final 13 Invitations](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=319-27672), 9 screens (13.1 to 13.9), approved and built, see `handoff-116.md`.

## Working notes
- Local tests of the app need the local PUBLISHABLE key: with the older anon key the login function answers "No match".
- Expo Go with `--no-dev` keeps an old bundle: put a small relay in front that renames the bundle key.
- `expo-doctor`: masked-view is unmaintained (comes with expo-router); other failures there came and went with the network.
- `.env` points to HOSTED: override the URL and key for local tests only.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
