import { useEffect } from "react";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

// The turning ring of a button that is working. It keeps turning with the reduce-motion setting,
// because it is the only sign that something happens.
export function Spinner({ size = 24, color }: { size?: number; color: string }) {
  const turn = useSharedValue(0);

  useEffect(() => {
    turn.set(
      withRepeat(
        withTiming(360, { duration: 900, easing: Easing.linear }),
        -1,
        false,
        undefined,
        ReduceMotion.Never,
      ),
    );
  }, [turn]);

  const turning = useAnimatedStyle(() => ({ transform: [{ rotate: turn.get() + "deg" }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, turning]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={9.5}
          fill="none"
          stroke={color}
          strokeOpacity={0.22}
          strokeWidth={3}
        />
        <Circle
          cx={12}
          cy={12}
          r={9.5}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="16 60"
        />
      </Svg>
    </Animated.View>
  );
}
