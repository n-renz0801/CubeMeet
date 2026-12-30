import { Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { usePressed } from "@/components/ui/use-pressed";
import { MAX_FONT } from "@/features/auth/getting-in/layout";
import { ease, part } from "@/features/auth/getting-in/motion";
import { colors } from "@/theme/colors";

const SHADOW = { boxShadow: "0px 8px 22px rgba(6, 14, 62, 0.2)" };

// The white button under the badge. While the badge turns, its words change to those of the other side.
export function MainButton({
  label,
  turnedLabel,
  turned = false,
  turn,
  height,
  loading = false,
  onPress,
}: {
  label: string;
  turnedLabel?: string;
  // The badge shows its white side.
  turned?: boolean;
  turn?: SharedValue<number>;
  height: number;
  loading?: boolean;
  onPress: () => void;
}) {
  const front = useAnimatedStyle(() => ({
    opacity: turn ? 1 - ease.fade(part(turn.get(), 0.74, 1.04)) : 1,
  }));
  const back = useAnimatedStyle(() => ({
    opacity: turn ? ease.fade(part(turn.get(), 1.04, 1.34)) : 0,
  }));
  const circle = height - 12;
  const { style, touch } = usePressed();
  return (
    <Animated.View style={style}>
      <Pressable
        {...touch}
        accessibilityRole="button"
        accessibilityLabel={turned && turnedLabel ? turnedLabel : label}
        accessibilityState={{ busy: loading, disabled: loading }}
        disabled={loading}
        onPress={onPress}
        style={[SHADOW, { height }]}
        className="flex-row items-center rounded-full bg-card pl-[26px] pr-1.5 active:bg-line"
      >
        <View className="flex-1 justify-center">
          <Animated.View style={front}>
            <Words text={label} />
          </Animated.View>
          {turnedLabel ? (
            <Animated.View style={[{ position: "absolute", left: 0, right: 0 }, back]}>
              <Words text={turnedLabel} />
            </Animated.View>
          ) : null}
        </View>
        <View
          className="items-center justify-center rounded-full bg-primary"
          style={{ width: circle, height: circle }}
        >
          {loading ? (
            <Spinner size={22} color={colors.onPrimary} />
          ) : (
            <Icon name="next" size={22} color={colors.onPrimary} />
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function Words({ text }: { text: string }) {
  return (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={MAX_FONT}
      textBreakStrategy="simple"
      className="type-button-large pr-0.5 text-primary"
    >
      {text}
    </Text>
  );
}

export function GlassButton({
  label,
  height,
  onPress,
}: {
  label: string;
  height: number;
  onPress: () => void;
}) {
  const { style, touch } = usePressed();
  return (
    <Animated.View style={[{ flex: 1 }, style]}>
      <Pressable
        {...touch}
        accessibilityRole="button"
        onPress={onPress}
        style={{ height }}
        className="items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/15 px-2 active:bg-on-primary/30"
      >
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT}
          textBreakStrategy="simple"
          className="type-button-medium px-0.5 text-on-primary"
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
