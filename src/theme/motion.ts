import { Easing } from "react-native-reanimated";

// The three curves of the app (docs/SCREENS.md, "Motion"): what moves, what fades, what enters.
export const curves = {
  move: Easing.bezier(0.6, 0, 0.2, 1),
  fade: Easing.bezier(0.42, 0, 0.28, 1),
  enter: Easing.bezier(0.2, 0.65, 0.3, 1),
};
