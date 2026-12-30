import type { ReactNode } from "react";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { comingTime, risen, type RisingPart } from "./coming-up";

// Room for the letters that hang below the last line: Android cuts them off while something fades.
const ROOM = 16;

// A part of Home that follows the cube when Home comes up. All other times it does nothing.
export function Rise({
  part,
  text = false,
  children,
}: {
  part: RisingPart;
  text?: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const { opacity, y } = risen(part, comingTime.get());
    return { opacity, transform: [{ translateY: y }] };
  });
  return (
    <Animated.View style={[text && { paddingBottom: ROOM, marginBottom: -ROOM }, style]}>
      {children}
    </Animated.View>
  );
}
