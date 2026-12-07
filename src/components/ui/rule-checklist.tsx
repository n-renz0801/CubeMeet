import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

// Same value as the `success` token in tailwind.config.js, and gray-600 for the unmet icon
// (Ionicons needs plain color strings).
const SUCCESS = "#17803D";
const MUTED = "#4B5563";

export type RuleStatus = { id: string; label: string; met: boolean };

type RuleChecklistProps = {
  rules: RuleStatus[];
  title?: string;
};

export function RuleChecklist({ rules, title = "Your password needs" }: RuleChecklistProps) {
  return (
    <View accessibilityRole="list" accessibilityLabel={title} className="mt-2">
      <Text className="mb-1 font-body text-sm text-gray-600">{title}</Text>
      <View className="gap-1">
        {rules.map((rule) => (
          <View
            key={rule.id}
            accessible
            accessibilityLabel={rule.label + ", " + (rule.met ? "met" : "not met")}
            className="min-h-[24px] flex-row items-center gap-2"
          >
            <Ionicons
              name={rule.met ? "checkmark-circle" : "ellipse-outline"}
              size={18}
              color={rule.met ? SUCCESS : MUTED}
            />
            <Text
              className={
                rule.met
                  ? "flex-1 font-body-medium text-sm text-success"
                  : "flex-1 font-body text-sm text-gray-600"
              }
            >
              {rule.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
