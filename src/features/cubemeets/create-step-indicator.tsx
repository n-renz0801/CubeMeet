import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

export const CREATE_STEPS = ["Details", "Events", "Review"] as const;

// One bar. It fills from the left when its step comes, and empties when you go back.
function Bar({ on }: { on: boolean }) {
  const fill = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(on ? "0%" : "-101%", { duration: times.slide, easing: curves.move }),
      },
    ],
  }));
  return (
    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-bone">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: 3, backgroundColor: colors.primary },
          fill,
        ]}
      />
    </View>
  );
}

// Where you are while making a Cubemeet: one bar for each step. It is not tappable, the flow moves
// with Next and Back.
export function CreateStepIndicator({ current }: { current: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={
        "Step " + (current + 1) + " of " + CREATE_STEPS.length + ", " + CREATE_STEPS[current]
      }
      accessibilityValue={{ min: 1, max: CREATE_STEPS.length, now: current + 1 }}
      className="flex-row gap-1.5"
    >
      {CREATE_STEPS.map((step, index) => (
        <Bar key={step} on={index <= current} />
      ))}
    </View>
  );
}
