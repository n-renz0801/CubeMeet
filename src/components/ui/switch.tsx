import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

const TRAVEL = 20;

// Only the drawing. In a row the whole row is the control (ListRow, `on`).
export function SwitchTrack({ on, locked = false }: { on: boolean; locked?: boolean }) {
  const place = useSharedValue(on ? 1 : 0);
  const fill = locked ? colors.picked : colors.primary;
  const empty = locked ? colors.line : colors.off;

  useEffect(() => {
    place.set(
      withTiming(on ? 1 : 0, {
        duration: 220,
        easing: curves.move,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [on, place]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(place.get(), [0, 1], [empty, fill]),
  }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: place.get() * TRAVEL }] }));

  return (
    <Animated.View style={[{ width: 52, height: 32, borderRadius: 16, padding: 3 }, track]}>
      <Animated.View
        style={[
          {
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: colors.card,
            boxShadow: "0px 2px 8px rgba(10, 26, 92, 0.22)",
          },
          knob,
        ]}
      />
    </Animated.View>
  );
}

// On or off, at once and without a Save button.
export function Switch({
  label,
  on,
  onChange,
  locked = false,
}: {
  // Spoken: what is turned on or off.
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
  // Shown, but it cannot be changed (now).
  locked?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled: locked }}
      aria-checked={on}
      disabled={locked}
      onPress={() => {
        feel.tick();
        onChange(!on);
      }}
      hitSlop={{ left: 8, right: 8 }}
    >
      <View className="h-11 justify-center">
        <SwitchTrack on={on} locked={locked} />
      </View>
    </Pressable>
  );
}
