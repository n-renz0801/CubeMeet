import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme/colors";

type SectionHeadingProps = {
  // A FILLED icon (its weight matches the bold title).
  icon?: ComponentProps<typeof Ionicons>["name"];
  title: string;
  count?: number;
  // One quiet text action at the right end, for example "Change".
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
  // Anything else at the right end (a menu button).
  right?: ReactNode;
};

// The heading above a card, the same on every screen.
export function SectionHeading({ icon, title, count, action, right }: SectionHeadingProps) {
  return (
    <View className="mb-2 min-h-[32px] flex-row items-center gap-2 px-1">
      {icon ? <Ionicons name={icon} size={20} color={colors.primary} /> : null}
      <Text
        accessibilityRole="header"
        accessibilityLabel={count === undefined ? title : title + ", " + count}
        numberOfLines={2}
        className="shrink font-heading-extrabold text-lg text-ink"
      >
        {title}
      </Text>
      {count !== undefined ? (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="font-body-medium text-base text-gray-600"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {count.toLocaleString("en-US")}
        </Text>
      ) : null}
      <View className="flex-1" />
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          onPress={action.onPress}
          hitSlop={4}
          className="min-h-[44px] justify-center pl-2 active:opacity-70"
        >
          <Text className="font-body-medium text-base text-primary">{action.label}</Text>
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}
