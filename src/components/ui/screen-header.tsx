import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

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
  const liveUnread = useUnreadNotifications().unreadCount;
  const unreadCount = unreadCountProp ?? liveUnread;
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push("/notifications")}
          hitSlop={2}
          className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
        >
          <Ionicons name="notifications-outline" size={24} color={INK} />
          {unreadCount > 0 ? (
            <View className="absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1">
              <Text className="font-body-semibold text-xs text-on-primary">
                {unreadCount > 99 ? "99+" : unreadCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}
