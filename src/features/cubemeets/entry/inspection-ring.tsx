import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { colors } from "@/theme/colors";

// From here on the solve gets +2.
export const INSPECTION_MS = 15000;

const SIZE = 280;
const STROKE = 9;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Fills clockwise from the top in the 15 seconds of inspection. It moves with the reduce-motion setting
// too, because it is the clock. `full`: the solve can start.
export function InspectionRing({ full }: { full: boolean }) {
  const filled = useSharedValue(0);

  useEffect(() => {
    filled.set(
      withTiming(1, {
        duration: INSPECTION_MS,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [filled]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - filled.get()) }));
  const circle = {
    cx: SIZE / 2,
    cy: SIZE / 2,
    r: RADIUS,
    fill: "none",
    stroke: colors.onPrimary,
    strokeWidth: STROKE,
  };

  return (
    <View style={{ transform: [{ rotate: "-90deg" }] }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle {...circle} strokeOpacity={full ? 1 : 0.18} />
        {full ? null : (
          <AnimatedCircle
            {...circle}
            strokeLinecap="round"
            strokeDasharray={[LENGTH, LENGTH]}
            animatedProps={arc}
          />
        )}
      </Svg>
    </View>
  );
}
