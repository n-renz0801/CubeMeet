import { Easing } from "react-native-reanimated";

// The three curves of the app (docs/SCREENS.md, "Motion"): what moves, what fades, what enters.
export const curves = {
  move: Easing.bezier(0.6, 0, 0.2, 1),
  fade: Easing.bezier(0.42, 0, 0.28, 1),
  enter: Easing.bezier(0.2, 0.65, 0.3, 1),
};

// How long things take, in milliseconds. A touch is answered at once, and what leaves is quicker than
// what comes. Nothing in the app itself takes longer than a sheet that slides up.
export const times = {
  // A button gives way, and comes back.
  press: 110,
  release: 180,
  // Something appears or changes in its place.
  fade: 160,
  // Content takes the place of what was loading; the rows under a gap close it.
  arrive: 220,
  // The thumb of a switch.
  slide: 260,
  // A question over the page, and a sheet.
  card: { in: 280, out: 160 },
  sheet: { in: 320, out: 220 },
};
