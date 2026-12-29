import { Text, View } from "react-native";

import { initials } from "@/components/ui/avatar";

// A community in a row: a blue square with its initials. Decorative, the name stands beside it.
export function CommunitySquare({ name }: { name: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-11 w-11 items-center justify-center rounded-chip bg-primary"
    >
      <Text allowFontScaling={false} className="font-heading-extrabold text-base text-on-primary">
        {initials(name)}
      </Text>
    </View>
  );
}
