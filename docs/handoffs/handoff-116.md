# CubeMeet handoff 116 (31 Dec 2026): R23 online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R23 are online; R23 (invitations) was the last approved step.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/SCREENS.md` page 13.

## State of R23
- Database D21: `supabase/migrations/20261231160000_cubemeet_invitations.sql`, on local and hosted. 2242 tests pass.
- App: `cubemeet-invitations-api.ts`, `invite-people-sheet.tsx`, `invitation-action.tsx` in `src/features/cubemeets/`, and changes in the People page, the live page, the Cubemeet page and the bell.
- Phone message: a new branch in `supabase/functions/push/index.ts`, deployed (version 3), not tried on a phone.
- Seen on the web (375 wide): both kinds, yes and no, closed, private, full. On the Android emulator: bell, page, yes, no, invite with the keyboard open.

## FIRST
`git status; git log --oneline -5`

## Going online, and what is left (each with Renz's yes)
1. Done: commit `2ed9914` and push.
2. Done 31 Dec 2026: hosted migration D21. On `TransportError` run it again, with `NODE_OPTIONS=--dns-result-order=ipv4first`.
3. Done 31 Dec 2026: function `push` deployed.
4. Small update done 31 Dec 2026 (Android, group `9fb9c838`), not yet seen on a phone. Web done the same day; when the main address keeps the old version, `npx eas-cli@latest deploy:alias --prod --id <deployment>` moves it. An app without the update shows an invitation as "News".
5. Still open: a real phone notification (R21, steps in `handoff-114.md` point 6), Android's install window with a newer APK (R20), the merge into `main`.

## Working notes
- Local tests need the local PUBLISHABLE key; `.env` points to HOSTED.
- Expo Go with `--no-dev` keeps an old bundle: put a small relay in front that renames the bundle key. "News" rows in the bell are the sign of an old bundle.
- Accounts made through the local sign-up need `email_confirmed_at` set in the local database before they can log in.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
