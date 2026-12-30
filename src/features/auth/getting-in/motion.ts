import { Easing } from "react-native-reanimated";

// How long each move of the getting-in screens takes, in seconds. A shared value counts through it, and
// every part reads its own stretch of that time. Going back runs the same time the other way.
export const LENGTH = {
  // The first screen turns into the badge: it comes down on its strap.
  enter: 1.8,
  // The name moves up from its field, and the username is asked.
  username: 1.15,
  // The badge turns to its white side.
  turn: 1.65,
  // The badge leaves upwards and the cube of the code comes in.
  code: 1.75,
};
export const BACK_SPEED = 1.3;
// The intro before the first screen, and the same steps as fades.
export const INTRO = 4.55;
export const INTRO_STILL = 3.95;
// After the right code: the cube has its last wave behind it at `solved` and becomes the logo; the
// greeting leaves at `home`, and at `end` Home comes up out of the logo.
export const OUTRO = { solved: 0.76, home: 3.15, end: 3.45 };
// After a log in the badge turns to the name of the person; from `turned` it fades and leaves its logo,
// out of which Home comes up.
export const LOGGED_IN = { turned: 1.85, end: 2.21 };

// The curves of the app as plain functions, plus the two that only the badge has.
export const ease = {
  move: Easing.bezierFn(0.6, 0, 0.2, 1),
  fade: Easing.bezierFn(0.42, 0, 0.28, 1),
  enter: Easing.bezierFn(0.2, 0.65, 0.3, 1),
  drop: Easing.bezierFn(0.32, 0.48, 0.18, 1),
  leave: Easing.bezierFn(0.5, 0, 0.9, 0.6),
};

// How far a stretch of the time is done, 0 to 1.
export function part(time: number, from: number, to: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (time - from) / (to - from)));
}

export function between(from: number, to: number, share: number): number {
  "worklet";
  return from + (to - from) * share;
}
