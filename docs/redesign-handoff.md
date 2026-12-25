# CubeMeet redesign handoff (26 Dec 2026)

Written at Renz's request outside the normal handoff protocol. It covers the "Scoreboard" redesign only. `CLAUDE.md` still holds the working rules.

## Where things stand

- Branch `redesign/scoreboard`, local only. Not pushed, not merged. `main` is untouched at `cc954fa`.
- `7f749b6` is phase 1, `956bac5` is phase 2, `e348d01` is phase 3, and phase 4 is the commit after it. One phase remains.
- Nothing is uncommitted except the untracked `a.out` (leave that one alone).
- Renz has given no verdict on phases 1 to 4 yet (he asked for phases 3 and 4 before trying them). **Ask what he found before starting phase 5.**

## What Renz asked for and approved

1. A design review, report only. Done: Design Score C+, AI Slop Score B. Full report: `C:\Users\Renz\.claude\plans\review-cubemeet-s-design-with-stateful-storm-of-3e24197c-c503-46ef-b615-dec53fea2e0a.md`
2. "Modernize / rebrand the whole app" with the `mobile-redesign-app` skill. He chose the **Scoreboard** look from three options.
3. The five-phase plan, on this branch, one commit per phase. He says "start phase N" for each one; stop after each phase so he can try it.

**The look:** white page, near-black type, results as the biggest thing on screen, blue only on what can be tapped. Lines between rows; a card only for something that stands alone. No gradients, no shadows. Light mode only.

**Must not change:** tabs, routes, links, permissions, the database, or what a screen does. Wording changes only for finding 028.

**Left out on purpose:** dark mode (he deferred it), and Scrambles as its own screen (finding 023, adds a route: ask him separately).

## Done

**Phase 1, foundation** (001, 002, 003, 004, 005, 008, 009, 012, 020, 029)
- `inlineRem: 16` in `metro.config.js`: the root cause of the small buttons and mixed sizes.
- Six text sizes and one corner scale in `tailwind.config.js`.
- `AppHeader` replaces the gradient header and `BackHeader`. `Screen` handles the keyboard. `AuthScreen` frames the log-in screens. New `LogoMark` and `CountPill`.
- App icon and splash, drawn by `scripts/build-icons.py`.

**Phase 2, color** (010, 011)
- One palette, `src/theme/palette.json`, read by Tailwind and by `@/theme/colors`. Tailwind's own grays are off. Only the scramble pictures keep their own hex values.
- `CubemeetCover` draws a cube face from the Cubemeet's name.
- Fixed a phase 1 bug: sheets could stop about 50 px above the bottom. `Sheet` now slides with a transform. Do not go back to a Reanimated layout animation (`SlideInDown`) there.

**Phase 3, states** (015, 016, 017, 018, 022)
- `usePullRefresh(read)` gives `Screen` its pull to refresh; every main list and page has it.
- `Screen` takes `outOfDate`: a failed refresh keeps the old data and shows "Couldn't refresh. This may be out of date." under the header (`OutOfDateNote`). The Supabase client retries first, so it appears after about 7 seconds.
- `RowSkeleton`, `LogInPrompt` and `ErrorBlock` replace the spinners, bare sentences and error boxes.
- `useDiscardGuard` (built on `useLeaveGuard`, now in `components/ui`) asks before edits are lost.
- Known limit: when only the records or people part of a page fails to refresh, the note does not show.

**Phase 4, touch** (019, 021, 026)
- Every touch target answers a press: `active:bg-*` on rows and tiles, `active:opacity-70` on links and on anything with a fixed background.
- Removals ask with `ConfirmDialog` and `useConfirmAction`: community member, participant's event, attempt, all solves, person in a round, redo and replaced scramble, dropping your events, profile photo, and an advancement that deletes solves. The dialog sits INSIDE the `Sheet` it belongs to, so it opens over it.
- No question on purpose: invitations, friend requests and the community ownership request (can be sent again), one notification (already two taps), an unsent screenshot, a saved account that needs a new log-in, and events or rounds in an unsaved draft. "Tap again to save" on a correction and the review step of Edit round stay: they remove nothing.
- `expo-haptics` (heavy impact) when the timer turns green. The 8 and 12 second warnings still use `Vibration`.

## Next

**Phase 5, screens** (Round first, then Cubemeet, lists, profile, settings, forms)
- 007: in best-of rounds the big result slot is blank. Reuse `resultText` from `podium-card.tsx`. Add tabular numerals to times. Attempts wrap onto extra lines, more so since text grew.
- 031: the card date still cuts off ("Jan 9, 2027, 9:00 ..."). The round title now wraps to two lines instead of cutting.
- 006: move the main action to the footer on Registration settings, Feedback, Edit profile and Join community.
- 013: plain icons in Settings. 014: one segmented switch, and `PersonRow` everywhere. 024: a chevron only where a tap opens a screen. 025: a `FlatList` version of `Screen` for long lists.
- 027: the Next key does nothing on three forms; Delete account password has no autofill hint. 028: copy fixes. 030: covers are fixed and Friends now goes back to Profile, so it is likely closed.
- Close-out: rerun the review rubric and compare with the scores above.

## Loose ends

- Seen in Renz's own terminal while he was testing: "Can't perform a React state update on a component that hasn't mounted yet", pointing at `useLinking.native.js` inside expo-router. **Not investigated.** Unknown whether it is older than the redesign; compare with `main` before blaming either.
- The hairline on unselected tiles in Add events passed the code checks but was not seen on screen.
- `expo-linear-gradient` is unused now and still installed. `CARD_SHADOW` is a hairline that kept its old name.
- Phase 3 not seen on screen: the Podium after a pull (it is not re-read), the Add people sheet placeholder, and leaving a form while a save is running.
- Not checked at all: iOS, a real phone, web after log-in, Android's three-button bar since the redesign, and the participant's view.

## Testing without touching real data

`.env` points at the hosted database. For tests, override it for that one command:

- Set `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and `EXPO_PUBLIC_SUPABASE_KEY` to the `PUBLISHABLE_KEY` from `npx supabase status -o env`, then `npx expo start --port 8081 --localhost`. Do not set `CI=1`: it stops Metro seeing edits.
- Emulator: `emulator -avd Medium_Phone -read-only -no-snapshot-save`, then `adb reverse` for 8081 and 54321.
- If Renz has Metro running on 8081, use another port and point `TEMP`/`TMP` at your own folder, so the two caches never mix.
- To test offline, removing the `adb reverse` is not enough (open connections stay alive). Reverse 54321 to a small proxy that can drop or delay traffic.
- Expo Go often hangs on its first launch. Force-stop it and open it again. The first clean bundle takes about 30 seconds; fetch it once with curl first.
- "Bluetooth keeps stopping" is the emulator. `adb shell settings put global hide_error_dialogs 1` hides it.
- For the full on-screen keyboard: `adb shell settings put secure show_ime_with_hard_keyboard 1`, then pick "Show on-screen keyboard" in its floating menu.
- Test people were made with the auth admin API and the app's own database functions. Delete Cubemeets, communities, notifications, friendships, auth users and profiles afterwards, in that order. The 7 rows in `scrambles` were there before: leave them.

Checks before each commit: `npx tsc --noEmit`, `npx expo lint`, `npx prettier --check src`, then a walkthrough including the keyboard, a 360 px wide screen (`adb shell wm density 480`) and 1.3x text.

## Working with Renz

- Commit locally after each approved phase, plain message, no trailers. Never push unless he asks.
- He asked for commands to finish quickly: poll instead of fixed waits, run independent checks together, never skip a check to save time.
- No mockups or design pictures: describe the change in chat, then build.
- Short answers, one question at a time, and say plainly what was not checked.
