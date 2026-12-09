import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BellButton } from "./bell-button";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

type ScreenHeaderProps = {
  title: string;
  unreadCount?: number;
  // Shows a gear next to the bell that opens the Settings screen (signed-in Profile tab).
  showSettings?: boolean;
};

export function ScreenHeader({
  title,
  unreadCount: unreadCountProp,
  showSettings = false,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-row items-center justify-between border-b border-ink bg-card px-4 pb-3"
      style={{ paddingTop: insets.top + 8 }}
    >
      <Text accessibilityRole="header" className="font-heading text-2xl text-ink">
        {title}
      </Text>
      <View className="flex-row items-center gap-1">
        {showSettings ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            onPress={() => router.push("/settings")}
            hitSlop={2}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
          >
            <Ionicons name="settings-outline" size={24} color={INK} />
          </Pressable>
        ) : null}
        <BellButton unreadCount={unreadCountProp} />
      </View>
    </View>
  );
}
