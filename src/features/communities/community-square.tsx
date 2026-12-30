import { Text, View } from "react-native";

import { initials } from "@/components/ui/avatar";

// A community in a row: a blue square with its initials, white on the stage. Decorative, the name stands
// beside it.
export function CommunitySquare({ name, on = "page" }: { name: string; on?: "page" | "stage" }) {
  const stage = on === "stage";
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={
        "h-11 w-11 items-center justify-center rounded-chip " + (stage ? "bg-card" : "bg-primary")
      }
    >
      <Text
        allowFontScaling={false}
        className={
          "font-heading-extrabold text-base " + (stage ? "text-primary" : "text-on-primary")
        }
      >
        {initials(name)}
      </Text>
    </View>
  );
}
