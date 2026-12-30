import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { curves } from "@/theme/motion";

const STEPS = [1, 2, 3, 4];

// Which of the four steps of a new account this is: four stickers that turn white one by one.
export function StepPill({ step, delay }: { step: number; delay: number }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Step ${step} of 4`}
      className="h-[46px] flex-row items-center gap-[5px] rounded-full border border-on-primary/20 bg-on-primary/15 px-[15px]"
    >
      {STEPS.map((number) => (
        <Sticker key={number} on={number <= step} delay={delay} />
      ))}
    </View>
  );
}

function Sticker({ on, delay }: { on: boolean; delay: number }) {
  const white = useSharedValue(on ? 1 : 0.3);
  useEffect(() => {
    white.set(withDelay(delay, withTiming(on ? 1 : 0.3, { duration: 300, easing: curves.fade })));
  }, [on, delay, white]);
  const style = useAnimatedStyle(() => ({ opacity: white.get() }));
  return (
    <Animated.View style={style}>
      <View className="h-[9px] w-[9px] rounded-[3px] bg-on-primary" />
    </Animated.View>
  );
}
