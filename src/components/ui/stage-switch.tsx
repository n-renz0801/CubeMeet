import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

// How high the switch is, at any text size.
export const STAGE_SWITCH = 46;
const EDGE = 3;

type Option<T extends string> = { key: T; label: string };

// The switch between the parts of a page, on the cobalt stage. The bright pill moves to the chosen one.
export function StageSwitch<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (key: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const place = Math.max(
    0,
    options.findIndex((option) => option.key === value),
  );
  const at = useSharedValue(place);
  const each = Math.max(0, width - 2 * EDGE) / options.length;

  useEffect(() => {
    at.set(withTiming(place, { duration: times.slide, easing: curves.move }));
  }, [at, place]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * each }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      className="flex-row overflow-hidden rounded-full"
      style={{ height: STAGE_SWITCH, padding: EDGE }}
    >
      <View
        className="absolute inset-0"
        style={{ backgroundColor: colors.stageDeep, opacity: 0.32, pointerEvents: "none" }}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            left: EDGE,
            top: EDGE,
            bottom: EDGE,
            width: each,
            pointerEvents: "none",
          },
          pill,
        ]}
      >
        <View className="flex-1 rounded-full bg-accent" />
      </Animated.View>
      {options.map(({ key, label }) => {
        const on = key === value;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            onPress={() => {
              if (!on) feel.tick();
              onChange(key);
            }}
            hitSlop={{ top: EDGE, bottom: EDGE }}
            className="flex-1 items-center justify-center rounded-full px-1"
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={1.2}
              className={"type-label-control " + (on ? "text-on-primary" : "text-on-stage")}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
