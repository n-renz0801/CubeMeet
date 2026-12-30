import type { ReactNode } from "react";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { curves, times } from "@/theme/motion";

// The color of a tile that is chosen. It fades in behind what is on the tile, and out again. Put it
// first in the tile, over the color the tile has when it is not chosen. Most of it is there at once,
// as the words on it change their color at once.
export function Fill({
  on,
  color,
  radius,
  edge = 0,
}: {
  on: boolean;
  color: string;
  radius: number;
  // How wide the edge of the tile is: it is covered too.
  edge?: number;
}) {
  const shown = useAnimatedStyle(() => ({
    opacity: withTiming(on ? 1 : 0, { duration: times.fade, easing: curves.enter }),
  }));
  return (
    <Animated.View
      aria-hidden
      style={[
        {
          position: "absolute",
          left: -edge,
          right: -edge,
          top: -edge,
          bottom: -edge,
          borderRadius: radius,
          backgroundColor: color,
          pointerEvents: "none",
        },
        shown,
      ]}
    />
  );
}

// One of two looks of the same words or icon: the other fades over it.
export function Look({
  on,
  over = false,
  children,
}: {
  on: boolean;
  // Lies over the other one, which gives the size.
  over?: boolean;
  children: ReactNode;
}) {
  const fade = useAnimatedStyle(() => ({
    opacity: withTiming(on ? 1 : 0, { duration: times.fade, easing: curves.fade }),
  }));
  return (
    <Animated.View
      aria-hidden={over}
      style={[
        over
          ? {
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              justifyContent: "center",
              pointerEvents: "none",
            }
          : { alignSelf: "stretch" },
        fade,
      ]}
    >
      {children}
    </Animated.View>
  );
}
