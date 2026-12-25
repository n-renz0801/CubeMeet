import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";
import { colors } from "@/theme/colors";

// The bell that opens the Notifications screen, with the unread badge. The badge is
// blue: red is kept for DNF and errors.
export function BellButton() {
  const { unreadCount } = useUnreadNotifications();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
      }
      onPress={() => router.push("/notifications")}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
    >
      <Ionicons name="notifications-outline" size={24} color={colors.ink} />
      {unreadCount > 0 ? (
        <View className="absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1">
          <Text maxFontSizeMultiplier={1.2} className="font-body-semibold text-xs text-on-primary">
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
