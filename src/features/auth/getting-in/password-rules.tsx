import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { MAX_FONT } from "@/features/auth/getting-in/layout";
import { PASSWORD_RULES } from "@/features/auth/sign-up-api";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

// The same rules in one row: an example says as much as a sentence. The sentence is spoken.
const SHORT: Record<string, string> = { length: "8+", upper: "ABC", lower: "abc", number: "123" };

export function PasswordRules({ password, missed }: { password: string; missed: boolean }) {
  return (
    <View accessibilityRole="list" className="flex-row justify-between px-1">
      {PASSWORD_RULES.map(({ id, label, test }) => {
        const met = test(password);
        return (
          <View
            key={id}
            accessible
            accessibilityLabel={label + (met ? ", done" : ", missing")}
            className="flex-row items-center gap-1.5"
          >
            <Mark met={met} missed={missed} />
            <Text
              maxFontSizeMultiplier={MAX_FONT}
              className={
                "type-label-caption " +
                (met ? "text-success" : missed ? "text-error" : "text-muted")
              }
            >
              {SHORT[id]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Mark({ met, missed }: { met: boolean; missed: boolean }) {
  const full = useSharedValue(met ? 1 : 0);
  useEffect(() => {
    full.set(withTiming(met ? 1 : 0, { duration: 250, easing: curves.fade }));
  }, [met, full]);
  const fill = useAnimatedStyle(() => ({ opacity: full.get() }));
  return (
    <View
      className="h-4 w-4 rounded-full"
      style={{ borderWidth: 1.5, borderColor: missed && !met ? colors.error : colors.off }}
    >
      <Animated.View style={[{ position: "absolute", left: -1.5, top: -1.5 }, fill]}>
        <View className="h-4 w-4 items-center justify-center rounded-full bg-success">
          <Icon name="check" size={11} color={colors.onPrimary} />
        </View>
      </Animated.View>
    </View>
  );
}
