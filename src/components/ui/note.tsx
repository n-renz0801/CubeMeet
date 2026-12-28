import { Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { colors } from "@/theme/colors";

// One line above or between content. quiet: something to know. problem: something went wrong; the
// icon and the words say so too, never the color alone.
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
  return (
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
  );
}
