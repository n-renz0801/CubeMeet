import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { curves, times } from "@/theme/motion";

// A button gives way a little under the finger and comes back. Put `style` on an Animated.View around
// the Pressable and `touch` on the Pressable. Rows and tiles do not move: there the color answers.
export function usePressed(to = 0.97) {
  const still = useReducedMotion();
  const down = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 - down.get() * (1 - to) }] }));

  function go(value: number, duration: number) {
    if (!still) down.set(withTiming(value, { duration, easing: curves.enter }));
  }

  return {
    style,
    touch: {
      onPressIn: () => go(1, times.press),
      onPressOut: () => go(0, times.release),
    },
  };
}
