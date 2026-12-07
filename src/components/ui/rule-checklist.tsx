import { Ionicons } from "@expo/vector-icons";
import { Text, View, useWindowDimensions } from "react-native";

// Same values as the `success` and `error` tokens in tailwind.config.js, and gray-600 for the
// unmet icon (Ionicons needs plain color strings).
const SUCCESS = "#17803D";
const ERROR = "#C62828";
const MUTED = "#4B5563";

// At this text scale and above, the two columns become one so labels do not get cramped.
const ONE_COLUMN_FONT_SCALE = 1.3;

export type RuleStatus = { id: string; label: string; met: boolean };

type RuleChecklistProps = {
  rules: RuleStatus[];
  // True after a failed submit: unmet rules turn red and swap their circle for an alert icon.
  failed?: boolean;
};

export function RuleChecklist({ rules, failed = false }: RuleChecklistProps) {
  const { fontScale } = useWindowDimensions();
  const itemWidth = fontScale >= ONE_COLUMN_FONT_SCALE ? "w-full" : "w-1/2";

  return (
    <View
      accessibilityRole="list"
      accessibilityLabel="Password requirements"
      className="mt-2 flex-row flex-wrap gap-y-1"
    >
      {rules.map((rule) => {
        const unmetFailed = failed && !rule.met;
        const iconName = rule.met
          ? "checkmark-circle"
          : unmetFailed
            ? "alert-circle"
            : "ellipse-outline";
        const iconColor = rule.met ? SUCCESS : unmetFailed ? ERROR : MUTED;
        const textClass = rule.met
          ? "font-body-medium text-success"
          : unmetFailed
            ? "font-body text-error"
            : "font-body text-gray-600";

        return (
          <View
            key={rule.id}
            accessible
            accessibilityLabel={rule.label + ", " + (rule.met ? "met" : "not met")}
            className={"min-h-[24px] flex-row items-center gap-2 pr-2 " + itemWidth}
          >
            <Ionicons name={iconName} size={18} color={iconColor} />
            <Text className={"flex-1 text-sm " + textClass}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}
