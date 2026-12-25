import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { colors } from "@/theme/colors";

import { Card, rowDivider } from "./card";
import { Sheet } from "./sheet";

type IconName = ComponentProps<typeof Ionicons>["name"];

export type MenuItem = {
  label: string;
  icon: IconName;
  onPress: () => void;
  // One short line under the label, only when the label alone is not enough.
  detail?: string;
  // Removes something or can't be undone: red, and in its own group at the bottom.
  danger?: boolean;
  // Shown but not available now; `detail` says why.
  disabled?: boolean;
};

// iOS can't open a second modal while the first is still closing, so the action waits for it.
const CLOSE_MS = Platform.OS === "ios" ? 400 : 0;

// The Manage and More menus: every action of a screen that is not its main one, in one place.
export function ActionMenu({
  visible,
  title,
  items,
  onClose,
}: {
  visible: boolean;
  title: string;
  items: MenuItem[];
  onClose: () => void;
}) {
  const groups = [items.filter((item) => !item.danger), items.filter((item) => item.danger)];

  function choose(item: MenuItem) {
    onClose();
    if (CLOSE_MS === 0) item.onPress();
    else setTimeout(item.onPress, CLOSE_MS);
  }

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <View className="gap-3 pb-1">
        {groups.map((group, groupIndex) =>
          group.length > 0 ? (
            <Card key={groupIndex}>
              {group.map((item, index) => {
                const tint = item.disabled
                  ? colors.faint
                  : item.danger
                    ? colors.error
                    : colors.primary;
                return (
                  <Pressable
                    key={item.label}
                    accessibilityRole="menuitem"
                    accessibilityLabel={item.detail ? item.label + ". " + item.detail : item.label}
                    accessibilityState={{ disabled: item.disabled === true }}
                    onPress={item.disabled ? undefined : () => choose(item)}
                    className={
                      "min-h-[56px] flex-row items-center gap-3 px-4 py-2" +
                      (item.disabled ? "" : " active:bg-ink/5") +
                      rowDivider(index === 0)
                    }
                  >
                    <Ionicons name={item.icon} size={22} color={tint} />
                    <View className="flex-1">
                      <Text
                        className={
                          "font-body-medium text-base " +
                          (item.disabled
                            ? "text-gray-600"
                            : item.danger
                              ? "text-error"
                              : "text-ink")
                        }
                      >
                        {item.label}
                      </Text>
                      {item.detail ? (
                        <Text className="font-body text-sm text-gray-600">{item.detail}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          ) : null,
        )}
      </View>
    </Sheet>
  );
}

// The button that opens a menu. In the header it is a pale blue pill with its word; on a card it is a
// quiet "..." circle.
export function MenuButton({
  label,
  onPress,
  onHeader = false,
}: {
  // What the menu is about, for example "Manage" (header) or "More for 3x3x3" (card).
  label: string;
  onPress: () => void;
  onHeader?: boolean;
}) {
  if (onHeader) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className="min-h-[44px] justify-center rounded-full bg-primary/10 px-4 active:bg-primary/20"
      >
        <Text maxFontSizeMultiplier={1.3} className="font-body-semibold text-base text-primary">
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
    >
      <Ionicons name="ellipsis-horizontal" size={22} color={colors.muted} />
    </Pressable>
  );
}
