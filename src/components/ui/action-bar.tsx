import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme/colors";

type IconName = ComponentProps<typeof Ionicons>["name"];

export type BarAction = {
  // One or two short words; it stands under the icon.
  label: string;
  // Spoken when the label alone is not enough ("Remove round 2").
  accessibilityLabel?: string;
  icon: IconName;
  onPress: () => void;
  // Removes something: a red icon, last in the row. It still asks before it runs.
  danger?: boolean;
  disabled?: boolean;
};

// The quiet row of everything that can be done with the thing above it, besides the main action of
// the screen: a gray icon over a small word. It is always in view, so nothing hides behind a "...".
// Large text on a narrow phone wraps to a second line rather than cutting a word.
export function ActionBar({ actions }: { actions: BarAction[] }) {
  if (actions.length === 0) return null;
  const ordered = [
    ...actions.filter((action) => !action.danger),
    ...actions.filter((action) => action.danger),
  ];
  return (
    <View accessibilityRole="toolbar" className="flex-row flex-wrap">
      {ordered.map((action) => (
        <Pressable
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          accessibilityState={{ disabled: action.disabled === true }}
          onPress={action.disabled ? undefined : action.onPress}
          style={{ flexGrow: 1 }}
          className={
            "min-h-[56px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-1 active:bg-ink/5" +
            (action.disabled ? " opacity-40" : "")
          }
        >
          <Ionicons
            name={action.icon}
            size={22}
            color={action.danger ? colors.error : colors.neutral}
          />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className="font-body-medium text-xs text-muted"
          >
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// One quiet action at the end of a row or a heading. `label` is spoken: the icon has no words.
export function IconButton({
  icon,
  label,
  onPress,
  tone = "quiet",
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  // blue: adds something. quiet: everything else.
  tone?: "quiet" | "blue";
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
    >
      <Ionicons name={icon} size={22} color={tone === "blue" ? colors.primary : colors.muted} />
    </Pressable>
  );
}
