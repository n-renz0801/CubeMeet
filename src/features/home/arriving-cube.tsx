import { useEffect, useRef, type RefObject } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { ease, part } from "@/features/auth/getting-in/motion";
import { GettingInSky, Glow } from "@/features/auth/getting-in/stage-glow";

import { comingTime, type CubePlace, type LogoPlace } from "./coming-up";
import { CELL, CENTER } from "./cube-planes";
import { CUBE_BOX } from "./cube-shapes";
import { TurningCube } from "./turning-cube";

// One cell of the flat cube of the logo, in its box.
export const LOGO_CELL = 0.1458;

// From the place of the logo to that of the cube, 0 to 1.
export function flown(time: number): number {
  "worklet";
  return ease.move(part(time, 0.42, 1.98));
}
// The flat cube and the one that turns look the same for a moment, and there they change over.
const isRound = (time: number) => {
  "worklet";
  return ease.fade(part(time, 0.74, 0.79));
};

// The cube of the stage. While Home comes up it starts where the logo stood.
export function HomeCube({
  from,
  root,
  onPlace,
  ...cube
}: Parameters<typeof TurningCube>[0] & {
  from: LogoPlace | null;
  // The page: places are measured in it.
  root: RefObject<View | null>;
  onPlace: (place: CubePlace) => void;
}) {
  const own = useRef<View>(null);
  const place = useSharedValue<CubePlace | null>(null);
  const { height } = cube;

  useEffect(() => {
    if (from === null) return;
    // After the first drawing, when it stands in its place.
    const timer = setTimeout(() => {
      root.current?.measureInWindow((rootX, rootY) => {
        own.current?.measureInWindow((x, y) => {
          const scale = height / CUBE_BOX.height;
          const next = {
            x: x - rootX + CENTER.x * scale,
            y: y - rootY + CENTER.y * scale,
            cell: CELL * scale,
          };
          place.set(next);
          onPlace(next);
        });
      });
    }, 60);
    return () => clearTimeout(timer);
    // Only once for each time Home comes up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, height]);

  const style = useAnimatedStyle(() => {
    const at = place.get();
    if (from === null) return { opacity: 1, transform: [{ translateX: 0 }] };
    if (at === null) return { opacity: 0, transform: [{ translateX: 0 }] };
    const time = comingTime.get();
    const left = 1 - flown(time);
    return {
      opacity: isRound(time),
      transform: [
        { translateX: (from.x - at.x) * left },
        { translateY: (from.y - at.y) * left },
        { scale: Math.pow((from.size * LOGO_CELL) / at.cell, left) },
      ],
    };
  });

  return (
    // The place is measured on a view that does not move.
    <View ref={own} collapsable={false}>
      <Animated.View needsOffscreenAlphaCompositing style={style}>
        <TurningCube {...cube} arriving={from !== null} />
      </Animated.View>
    </View>
  );
}

// Behind Home while it comes up: the blue of the screen before.
export function ComingBehind({ from, still = false }: { from: LogoPlace; still?: boolean }) {
  const { width } = useWindowDimensions();
  const radius = Math.min(width, 640) * 1.3;
  const light = from.light === undefined ? from.y : from.light;
  const glow = useAnimatedStyle(() => ({
    opacity: still ? 1 : 1 - ease.fade(part(comingTime.get(), 0.4, 1.15)),
  }));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <GettingInSky />
      {light === null ? null : (
        <Animated.View
          style={[{ position: "absolute", left: from.x - radius, top: light - radius }, glow]}
        >
          <Glow radius={radius} />
        </Animated.View>
      )}
    </View>
  );
}
