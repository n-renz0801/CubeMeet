import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Icon, type IconName } from "@/components/ui/icon";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

const SHADOW = {
  boxShadow: "0px 1px 2px rgba(10, 26, 92, 0.10), 0px 14px 34px rgba(10, 26, 92, 0.24)",
};

export type MenuItem = {
  icon: IconName;
  label: string;
  // Red. The one that removes most is the last.
  danger?: boolean;
  onPress: () => void;
};

// Two to six actions next to the button that opened them, growing out of its corner (top right). The
// parent places it, and closes it on a touch elsewhere. In a sheet: the `menu` of `Sheet`.
export function Menu({ items }: { items: MenuItem[] }) {
  const open = useSharedValue(0);
  useEffect(() => {
    open.set(
      withTiming(1, { duration: 180, easing: curves.enter, reduceMotion: ReduceMotion.System }),
    );
  }, [open]);
  const grow = useAnimatedStyle(() => ({
    opacity: open.get(),
    transform: [{ scale: 0.94 + 0.06 * open.get() }],
  }));

  return (
    <Animated.View
      accessibilityRole="menu"
      style={[{ width: 250, transformOrigin: "top right" }, grow]}
    >
      <View style={SHADOW} className="rounded-tile bg-card p-1.5">
        {items.map(({ icon, label, danger, onPress }) => (
          <Pressable
            key={label}
            accessibilityRole="menuitem"
            accessibilityLabel={label}
            onPress={onPress}
            className="min-h-[48px] flex-row items-center gap-3 rounded-solve px-3.5 active:bg-tint"
          >
            <Icon name={icon} size={21} color={danger ? colors.error : colors.ink} />
            <Text className={"type-body-input flex-1 " + (danger ? "text-error" : "text-ink")}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Animated.View>
  );
}
