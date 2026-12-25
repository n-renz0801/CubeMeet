import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable } from "react-native";

import { colors } from "@/theme/colors";

// A round icon button in the header, for example "+" on a tab.
export function HeaderButton({
  icon,
  label,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  // Spoken, because the button has no words.
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
    >
      <Ionicons name={icon} size={26} color={colors.primary} />
    </Pressable>
  );
}
