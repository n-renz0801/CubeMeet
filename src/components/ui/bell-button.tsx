import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";
import { colors } from "@/theme/colors";

// The bell that opens the Notifications screen, with the unread badge. It is drawn on the blue
// gradient header: a white bell and a white badge with blue text.
export function BellButton() {
  const { unreadCount } = useUnreadNotifications();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
      }
      onPress={() => router.push("/notifications")}
      hitSlop={2}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-white/15"
    >
      <Ionicons name="notifications-outline" size={24} color={colors.onPrimary} />
      {unreadCount > 0 ? (
        <View className="absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-card px-1">
          <Text className="font-body-semibold text-xs text-primary">
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
