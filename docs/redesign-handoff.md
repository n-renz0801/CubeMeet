# Building the final design ("Arena")

How to turn the Figma screens into the app. `CLAUDE.md` holds the working rules, `docs/SCREENS.md` the screens, `docs/ROADMAP.md` the order. The guide of the earlier "Scoreboard" redesign is in `docs/archive/redesign-handoff-scoreboard.md`.

## Where things stand (30 Dec 2026)
- Figma: 224 final screens on 11 pages named "Final". The owner called them final.
- Code: branch `redesign/arena`, made from `redesign/scoreboard`; merged into `main` on 30 Dec 2026. Steps R1 (look), R2 (shared parts), R3a and R3b (database) R4 (the live page, entering times), R5 (the Cubemeet page, Manage and its pages) R6 (making a Cubemeet), R7a (the list, search, drafts, pages without an account) R7b (four tabs, Home) R8 (getting in, intro and outro), R9 (communities), R10 (profile and friends), R11 (settings, notifications), R12 (checks on web and the Android emulator) are done: every screen is rebuilt.
- Next: iOS, a real phone; see the newest handoff.

## Building one screen
1. Find its number in Figma and its line in `docs/SCREENS.md`. Read the rule in the decisions file.
2. If it needs a D item, propose the migration and wait for the yes. Database and tests first, then the screen.
3. Take sizes and colors from the Figma file or `docs/SCREENS.md`, never from a screenshot. Colors come from `src/theme/palette.json`; no hex values in a screen.
4. Reuse the parts in `src/components/ui`. Change a part once, not per screen.
5. Build every state of it: loading, empty, no connection, not available, without an account, for organizers and for people who solve.
6. Remove the old screen and its route in the same step, and check who links to it.
7. When it works: delete the **NEW** mark in the decisions file, update the status file, and let the owner try it.

Keep from the older code, whatever the look: every removal asks first and says what is lost, a form asks before edits are lost, a failed refresh keeps the old data on screen, every touch answers, the phone vibrates when the timer turns green, long lists are virtual, `accessibilityLabel` on every icon-only button.

Already installed: Reanimated, Gesture Handler, `react-native-svg`, `expo-haptics`, Red Hat Display and Figtree.

## The look in code (R1)
- **Text**: one class per Figma style, "Heading/Section" is `type-heading-section` (`src/theme/type.js`). It sets font, size, line height and spacing, so no `font-*`, `text-<size>`, `leading-*` or `tracking-*` next to it.
- **Titles**: `<Title kind="stage">`, never a plain `Text` with `type-title-*`: Android cuts the bottom of "p" and "g", and padding does not help. Space under it comes from the container.
- **Corners**: `rounded-mark`, `-solve`, `-chip`, `-tile`, `-card`, `-card-large`, and `rounded-full`.
- **Icons**: `<Icon name="home" />`; all names are in `icon-drawings.ts`. The button around it carries the label.
- **Logo**: `<LogoMark size={72} on="blue" />`. Up to 48 it uses the small drawing. The app icon and splash come from the same file through `python scripts/build-icons.py`.
- `tailwind.config.js` has only these corners and no text sizes of its own.

Classes do not reach an `Animated.View` on the web: put `className` on a `View` inside it.

A shared value read inside a helper worklet is not seen by Reanimated: call `time.get()` in the `useAnimatedStyle` or `useAnimatedProps` itself, or the part stands still. A worklet never names a constant in a default value (`tilt = TILT`): on a phone that closes the whole app, on the web it works. Write `tilted ?? TILT` in the body. Something that fades in on a tap: set its value to 0 in the gesture itself, not in an effect, or it flashes first. Something placed by its own measured width: ignore a change under 1, or it shakes. `GestureHandlerRootView` fills its parent on Android: give it a width and height.

Android draws moving things differently from the web. A view cannot lean (`skew`, or a `matrix` with one): Android keeps one turn and one size and drops the rest, so nest two views (`Flat` in `turning-cube.tsx`) or draw the outline for every frame (`faceAt` in `morph-shapes.ts`). A view that fades fades each layer inside it by itself, and they shine through each other: `needsOffscreenAlphaCompositing` makes it one picture, but cuts off what is drawn outside the box of that view. Judge motion in a recording of `npx expo start --no-dev --minify`, not in development mode, which is much slower. `synchronouslyUpdateUIProps failed` in the log comes from a setting of Expo Go only.

`Sheet` slides with a transform on purpose. A Reanimated layout animation (`SlideInDown`) made sheets stop about 50 px above the bottom.

## The parts (R2)
All in `src/components/ui`. The first list came with the redesign, the second is older and was restyled.

New:
- `Page`: the frame of every screen. Give it a `stage` (a `Stage`) or a `toolbar` (a white page), and `tab` where the floating pill stands. `dock` floats a row or button over the end of the list.
- `Page` with `shrinking` and `StageSwitch` (the switch on cobalt): a stage that gets low while you scroll and rests high or low, never between. Example: `ProfileStage` in `src/features/profile`. `PersonLine` in `features/friends` is a row of a person.
- `Toolbar`: back or close, title (or `middle`: a search field), buttons. `on="stage"` on cobalt. `RoundButton`: main, soft, danger, glass, white; 56 beside a main button, `open` while its menu shows.
- `TabPill`: the four tabs, placed by `src/app/(tabs)/_layout.tsx`. A tab page leaves `TAB_ROOM` free at its end (`Page` with `tab` does).
- `Page` with `bare` and `Stage` with `fill`: the whole screen is blue, nothing below (Home with nothing planned).
- Home, `src/features/home`: `TurningCube` (the stage; flat strips placed by `cube-planes.ts`, drawn in `cube-strip.tsx`), `PeopleCube` (the still one in rows and while loading; both take colors from `cube-shapes.ts`), `LatelyCards`, `MetPeople`, `Ticket` (white, glass, torn). `/cubemeet?event=&round=&open=me` opens your own times, `open=advance` the list of who goes on.
- Home coming up: `comeUp(place)` in `features/home/coming-up.ts` hands over the place of a logo; `ComingUp` (root layout) keeps that logo on screen while the page changes, `HomeCube` takes over and the parts follow in `Rise`. `MorphCube` in `features/auth/getting-in` is the cube that turns into the logo. When the app opens, `Opening` (same file as `ComingUp`) holds the splash until the session is read, then `openInto` starts it faster or `openAsIs` skips it.
- `ListRow`: a row on the white page, without a card: icon, `symbol` (an event) or picture, `value`, `right`, or `on` for a switch. `Switch` stands alone.
- `Menu`: the small menu under the three dots, `items` with `danger`. Give it to `Sheet` as `menu`.
- For a Cubemeet, in `src/features/cubemeets`: `MeetRow` and `useJoin` (every list of Cubemeets), `EventTiles` (3.10), `Faces` (a stack of pictures), `when-text.ts` (every date on the new pages), `MeetName` and `MeetTitle` in `live/live-header` (the stage with the cube). `TabCube` there is the small cube of a tab. In `src/features/communities`: `CommunitySquare` (`on="stage"` is white), `CommunityRow` (every list of communities) and `useCommunityAnswers` (join, ask, accept, decline).
- `Stepper`: a number with less and more at its ends.
- `Note`: one line, quiet or a problem. `Spinner`. `LoadingRows`. `NotAvailable` (`backLabel`).

Restyled:
- `Button`: `primary` is 56 high (`small` makes it 44), others 44 (`large` makes them 56). `danger` is pale red and leads to a question; `danger-main` is the red answer in it; `stage` is white, for cobalt.
- `ConfirmDialog`: Cancel left, action right, one word each where it can be. Long labels stack by themselves. No icon.
- `Tile` and `TileRow` (`tile.tsx`): the pale tiles and the list of actions on both Manage pages.
- `StateBlock`: `art` is `first` (nothing yet), `out` (did not load) or `search` (not found, not available), plus one `action`.
- `SectionHeading`: `onPress` adds the arrow, `detail` a line.
- `Sheet` (`save` puts a check in its title, `action` another button, `tall` for long ones), `TextField`, `SearchField`, `SegmentedControl`, `Avatar` (a circle with two initials), `AnswerButtons` (cross, then check; `on="stage"`).

Motion and haptics (what moves and why: SCREENS.md, page 10). A screen never writes its own; it uses:
- `times` and `curves` in `src/theme/motion.ts`: every length and curve of the app.
- `feel` in `src/lib/feel.ts`: `tick` (a choice changed), `done`, `failed`, `hit` (the timer). A `Note` with `kind="problem"` and `useConfirmAction` already call it, so do not call it again beside them.
- `usePressed`: a button that gives way. `Button` and `RoundButton` have it.
- `Overlay`: the window behind `Sheet`, `ConfirmDialog` and the full-screen timer. A sheet that is only there while it is open goes in `<Presence>`, or it disappears without sliding down. What opens inside a sheet leaves together with it.
- `Arrive`: around what takes the place of a loading state. `Page` does the same for its own content: `arrives` (it takes the place of its loading page), `scrollKey` (the steps of a form), `list.set` (other rows), `list.glides` (rows change places). Give `Page` its `list` from the start, without rows while they load; a list that comes later draws the whole page anew.
- `useThumb` (what slides behind the chosen part), `Fill` and `Look` (a tile that fills with color), `EventChip` (one event in a row, the open one grows), `useGliding` and `useGrowing` for `layout` (nothing with reduce motion: Reanimated would then leave the part at its old place and size). `list.front` in `Page` is the row that passes in front of the others.
- On the web an `entering` animation with `withInitialValues` (or a `Keyframe`) takes its block out of the layout when it is done: use `arriving`, which avoids it. Classes do not reach an `Animated.View` there, so put a `View` with the classes inside. A browser also starts `entering` again when a row changes places: rows of a list use `ArrivingRow`.
- On Android a `View` that only sometimes takes no touch (`pointerEvents` "none") needs `collapsable={false}`, or everything in it is put there anew, and a window in it shuts and opens. A new window has the height without the bars for a moment: `Overlay` takes the height from `useSafeAreaFrame`.
- Going back on Android in Expo Go, the page you leave is empty while it slides away. An app with only the page library does the same, so it is not our code; look again in a real build.

`goBackOr(fallback)` (`go-back.ts`) is the Back of every page. `Button` with `glass` is the way out on cobalt; `ListRow` with `fresh` is unread (pale blue, dot), with `fresh={false}` read (quiet title); `TileRow` with `arrow={false}` acts at once.

The cube is one picture, `assets/images/cube.png`, exported from Figma with the owner's yes.

Built with the first screen that needs them: dropdown, big choices, status badge, square community picture, loading shape of a result.

Android cut the last word of a button label ("Add an event" became "Add an"). `Button` prevents it with `textBreakStrategy="simple"`, and a label without an icon takes the full width of the button ("Take it back" was still cut before that). Do the same for other short labels in Red Hat Display.

On the web `adjustsFontSizeToFit` does nothing. A time or name in a narrow box uses `webFit(text, size, room)` from `src/theme/web-fit.ts`. Spread it into one style object (`{ ...TABULAR, ...webFit(...) }`), never into a kept style array: NativeWind leaves old class names in such an array and the colors go wrong.

`navigation.getRootState()` in Expo Router has one route, `__root`; the real pages are in its inner state (`pages()` in `getting-in.tsx`).

## Testing without touching real data
`.env` points at the hosted database. For tests, override it for that one command:

- Set `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and `EXPO_PUBLIC_SUPABASE_KEY` to the `PUBLISHABLE_KEY` from `npx supabase status -o env`, then `npx expo start --port 8081 --offline` (without `--localhost`; with it Expo Go lost its connection). Do not set `CI=1`: it stops Metro seeing edits.
- Emulator: `emulator -avd Medium_Phone -no-snapshot-save` (not `-read-only`: every run leaves hundreds of MB in `%TEMP%\AndroidEmulator`), then `adb reverse` for 8081 and 54321.
- If the owner has Metro running on 8081, use another port and point `TEMP`/`TMP` at your own folder, so the two caches never mix.
- To test offline, removing the `adb reverse` is not enough (open connections stay alive). Reverse 54321 to a small proxy that can drop or delay traffic.
- Expo Go often hangs on its first launch. Force-stop it, wait two seconds and open it again. The first clean bundle takes about 30 seconds; fetch it once with curl first.
- "Bluetooth keeps stopping" is the emulator. `adb shell settings put global hide_error_dialogs 1` hides it. An emulator that ran for hours loses taps: restart it before blaming the app.
- For the full on-screen keyboard: `adb shell settings put secure show_ime_with_hard_keyboard 1`, then pick "Show on-screen keyboard" in its floating menu.
- Test people were made with the auth admin API and the app's own database functions. Delete Cubemeets, communities, notifications, friendships, auth users and profiles afterwards, in that order. The 7 rows in `scrambles` were there before: leave them.

Checks before each commit: `npx tsc --noEmit`, `npx expo lint`, `npx prettier --check src`, `npx supabase test db` after a migration, then a walkthrough including the keyboard, a 360 px wide screen (`adb shell wm density 480`) and 1.3x text.

## Loose ends in today's code
- "Can't perform a React state update on a component that hasn't mounted yet", pointing at `useLinking.native.js` inside expo-router, seen in the owner's terminal. Not investigated; compare with `main` first.
- `logo-mark.tsx` passes screen reader props to an svg, which logs two harmless warnings on the web. `icon.tsx` shows the fix.
- When only the records or people part of a page fails to refresh, the "out of date" note does not show.
- Not checked since the Scoreboard redesign: iOS, a real phone, a real screen reader, Android's three-button bar.

## Working with the owner
- One step at a time; stop after each so they can try it. Commit when they say so, plain message, no trailers. Never push unless asked.
- Commands should finish quickly: poll instead of fixed waits, run independent checks together, never skip a check to save time.
- Short answers, one question at a time, and say plainly what was not checked.
