import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenHeaderProps = {
  title: string;
  unreadCount?: number;
};

export function ScreenHeader({ title, unreadCount = 0 }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";

  return (
    <View
      className="flex-row items-center justify-between border-b border-gray-200 bg-white px-4 pb-3"
      style={{ paddingTop: insets.top + 8 }}
    >
      <Text accessibilityRole="header" className="text-2xl font-bold text-gray-900">
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => router.push("/notifications")}
        hitSlop={8}
        className="h-11 w-11 items-center justify-center rounded-full active:bg-gray-100"
      >
        <Ionicons name="notifications-outline" size={24} color="#111827" />
        {unreadCount > 0 ? (
          <View className="absolute right-0 top-0 min-w-[18px] items-center rounded-full bg-red-600 px-1">
            <Text className="text-xs font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
