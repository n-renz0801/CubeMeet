# CubeMeet handoff 116 (31 Dec 2026): R23 built, not online

For a new session in the Claude desktop app with this folder open. Work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. R1 to R22 are online. R23 (invitations) is the last approved step.

## Read first
`CLAUDE.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/SCREENS.md` page 13.

## State of R23
- Database D21: `supabase/migrations/20261231160000_cubemeet_invitations.sql`, LOCAL only. 2242 tests pass.
- App: `cubemeet-invitations-api.ts`, `invite-people-sheet.tsx`, `invitation-action.tsx` in `src/features/cubemeets/`, and changes in the People page, the live page, the Cubemeet page and the bell.
- Phone message: a new branch in `supabase/functions/push/index.ts`, not deployed, not tried.
- Seen on the web (375 wide): both kinds, yes and no, closed, private, full. On the Android emulator: bell, page, yes, no, invite with the keyboard open.

## FIRST
`git status; git log --oneline -5`

## Next, each with Renz's yes, in this order
1. Commit (files by name, never `a.out`) and push.
2. Hosted migration D21: `npx supabase db push --remote=nkajmynmcusknfmgwlgj --dry-run` first. It must be online before the app: without it inviting fails.
3. Deploy the function `push`.
4. Small update (Android) and the web deploy. An app without the update shows an invitation as "News".
5. Still open: a real phone notification (R21, steps in `handoff-114.md` point 6), Android's install window with a newer APK (R20), the merge into `main`.

## Working notes
- Local tests need the local PUBLISHABLE key; `.env` points to HOSTED.
- Expo Go with `--no-dev` keeps an old bundle: put a small relay in front that renames the bundle key. "News" rows in the bell are the sign of an old bundle.
- Accounts made through the local sign-up need `email_confirmed_at` set in the local database before they can log in.
- Ask before each package, migration, commit, push, build and deploy. Never touch `a.out`.
