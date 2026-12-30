import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { boxOf } from "./greeting";
import type { Layout } from "./layout";
import { MorphCube } from "./morph-cube";
import { MORPH } from "./morph-shapes";
import { ease, INTRO, INTRO_STILL, part } from "./motion";
import { GettingInSky } from "./stage-glow";

// The intro plays once, when the app opens for someone who is not logged in. Only in memory.
let played = false;
export function introPlayed(): boolean {
  return played;
}
export function introPlays() {
  played = true;
}

// The sky of the getting-in screens. The intro starts on the plain cobalt of the splash, so it comes in.
export function IntroSky({ time }: { time: SharedValue<number> }) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    opacity: still ? 1 : ease.fade(part(time.get(), 0, 0.7)),
  }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <GettingInSky />
    </Animated.View>
  );
}

// The cube that is solved and becomes the logo of the first screen. With reduced motion it is solved
// from the start, and the logo fades in over it (`logoShown`).
export function IntroCube({
  layout,
  time,
  still,
}: {
  layout: Layout;
  time: SharedValue<number>;
  still: boolean;
}) {
  const { size, down } = boxOf(layout.first.logo);
  const solved = useSharedValue(MORPH.cube);
  const style = useAnimatedStyle(() => ({
    opacity: still
      ? ease.fade(part(time.get(), 0.1, 0.7)) * (1 - ease.fade(part(time.get(), 1.8, 2.45)))
      : 1,
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: layout.first.logoY + down - size / 2,
          left: (layout.width - size) / 2,
        },
        style,
      ]}
    >
      <MorphCube size={size} time={still ? solved : time} scramble={!still} />
    </Animated.View>
  );
}

export function logoShown(time: number, still: boolean): number {
  "worklet";
  return still ? ease.fade(part(time, 1.8, 2.45)) : time >= MORPH.end ? 1 : 0;
}

// The words and buttons of the first screen, in the order in which they come.
const PARTS = {
  one: { from: 1.9, length: 0.7, still: 0.9, below: 12 },
  two: { from: 3.2, length: 0.7, still: 2.35, below: 12 },
  name: { from: 3.76, length: 0.635, still: 3.35, below: 0 },
  create: { from: 3.84, length: 0.65, still: 3.35, below: 12 },
  others: { from: 3.94, length: 0.6, still: 3.35, below: 12 },
};

export function IntroPart({
  part: name,
  time,
  still,
  text = false,
  children,
}: {
  part: keyof typeof PARTS;
  time: SharedValue<number>;
  still: boolean;
  text?: boolean;
  children: ReactNode;
}) {
  const { from, length, below, still: later } = PARTS[name];
  const style = useAnimatedStyle(() => {
    const now = time.get();
    if (still) {
      return {
        opacity: ease.fade(part(now, later, later + 0.55)),
        transform: [{ translateY: 0 }],
      };
    }
    return {
      opacity: ease.fade(part(now, from, from + 0.85 * length)),
      transform: [{ translateY: below * (1 - ease.enter(part(now, from, from + length))) }],
    };
  });
  // Room for the letters that hang below the line: Android cuts them off while it fades.
  return (
    <Animated.View style={[text && { paddingBottom: 16, marginBottom: -16 }, style]}>
      {children}
    </Animated.View>
  );
}

export function introLength(still: boolean): number {
  return still ? INTRO_STILL : INTRO;
}
