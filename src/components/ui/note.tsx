import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Icon, type IconName } from "@/components/ui/icon";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { times } from "@/theme/motion";

const comes = FadeIn.duration(times.fade);

// One line above or between content. quiet: something to know. problem: something went wrong; the
// icon and the words say so too, never the color alone, and the hand feels it.
export function Note({
  text,
  kind = "quiet",
  icon = kind === "problem" ? "alert" : "info",
}: {
  text: string;
  kind?: "quiet" | "problem";
  icon?: IconName;
}) {
  const problem = kind === "problem";
  useEffect(() => {
    if (problem) feel.failed();
  }, [problem, text]);
  return (
    <Animated.View entering={comes}>
      <View
        accessibilityRole={problem ? "alert" : undefined}
        accessibilityLiveRegion="polite"
        className={
          "flex-row items-start gap-2.5 rounded-chip px-3.5 py-3 " +
          (problem ? "bg-error-fill" : "bg-tint")
        }
      >
        <Icon name={icon} size={20} color={problem ? colors.error : colors.muted} />
        <Text className={"type-body-small flex-1 " + (problem ? "text-error" : "text-muted")}>
          {text}
        </Text>
      </View>
    </Animated.View>
  );
}
