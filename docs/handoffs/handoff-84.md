# CubeMeet handoff 84 (27 Dec 2026): start building, step R1

For a new session in the Claude desktop app with this folder open. You have the files, the terminal and the emulator: work directly, no uploads, no file cards.

## Project
CubeMeet organizes speedcubing competitions and meetups (Android, iOS, web) from one Expo codebase on Supabase. All features of the first release are built, in an older look. On 27 Dec 2026 Renz finalized a full redesign, "Arena": 224 screens in Figma, plus simpler rules for rounds. It is now built in steps, R1 to R12, one session each (`docs/ROADMAP.md`).

## Read first
1. `CLAUDE.md`, then `docs/IMPLEMENTATION_STATUS.md`
2. `docs/redesign-handoff.md` (how to build and test)
3. `docs/SCREENS.md`: only "How to use this file" and "Look"
4. `docs/DECISIONS_AND_OPEN_ITEMS.md`: only sections 1 and 2

## State
- Design and docs are final; no design question is open. In the code only the Arena colors are done.
- Database unchanged. R1 does not touch it.

## FIRST
Run `git status; git log --oneline -5`. If the docs of 27 Dec are not committed, ask Renz to commit them first. Then ask one question: build on a new branch `redesign/arena` made from `redesign/scoreboard` (recommended), or stay on it?

## This session: R1 only, the look
Figma file `j4FYGHgxLstw6N59S7Q5UN` (Figma connector; read only, change nothing). One part at a time, Renz looks at each:
1. **Fonts.** `npx expo install @expo-google-fonts/red-hat-display @expo-google-fonts/figtree`. Weights drawn: Red Hat Display 700, 800, 900; Figtree 500, 600, 700, 800. Today's names are in `src/app/_layout.tsx`, `tailwind.config.js` and `(tabs)/_layout.tsx`. Keep the class names `font-heading*` and `font-body*`, so about 320 uses change at once. Check that times still line up (`src/theme/tabular.ts`), then remove the two old font packages.
2. **Text sizes and corners.** Exact values: the 34 text styles and the radius variables of the file; shown on the boards Type `33:2126` and Space and shape `34:87`. Add them by role next to today's six sizes; the old ones go when the last old screen is rebuilt.
3. **Icons.** 33 solid icons on the board `31:3265` and six more on `74:1752` (link, doc, swap, chat, phone, image), all named Icon/..., as one `Icon` part with `react-native-svg`. Event icons stay the font. Screens switch over in their own step, not now.
4. **Logo.** "Cleaned up", node `161:388`: on white `161:414`, app icons `161:438`, small and one-color marks `161:518` (a separate drawing). Redraw `src/components/ui/logo-mark.tsx` (used by `auth-screen`, `signed-out-profile`). That board still shows an old tagline; the right one is "From cube to community.".
5. **App icon, Android layers, favicon, splash.** `scripts/build-icons.py` draws the old mark; change it to the new one. `app.json` holds old colors (`#151A24`, white splash); the intro of R8 starts on cobalt `#1B3FB8`, so the splash should be cobalt too. Expo Go does not show the real icon and splash: say so, and check the pictures.

Done when: every screen shows the new fonts and logo, nothing is cut off at 360 wide with 1.3x text, and typecheck, lint and prettier pass. Screens keep their old layout; that is expected until R4 to R11.

## At the end
Update the status file, delete finished **NEW** marks, write `handoff-85.md` for R2, ask Renz about the commit. Do not start R2.

## Working notes
- Short answers, one question at a time, an opinion with every choice. Say plainly what was not checked.
- Ask before each package, migration, commit and push. Never touch `a.out`.
- New ideas for the look are drawn in Figma on a new page first.
