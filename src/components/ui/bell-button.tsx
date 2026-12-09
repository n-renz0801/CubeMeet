import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

// Same values as the `ink` and `on-primary` tokens in tailwind.config.js (Ionicons needs plain
// color strings).
const INK = "#151A24";
const WHITE = "#FFFFFF";

type BellButtonProps = {
  // True on the blue gradient header: white bell, white badge with blue text. Otherwise the bell
  // is ink and the badge is blue with white text (never red).
  onGradient?: boolean;
  // Shows this count instead of the live one (the live count comes from the notifications
  // provider).
  unreadCount?: number;
};

// The bell that opens the Notifications screen, with the unread badge. One component for every
// header: ScreenHeader, GradientHeader and the Communities list.
export function BellButton({ onGradient = false, unreadCount: unreadCountProp }: BellButtonProps) {
  const liveUnread = useUnreadNotifications().unreadCount;
  const unreadCount = unreadCountProp ?? liveUnread;
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push("/notifications")}
      hitSlop={2}
      className={
        onGradient
          ? "h-11 w-11 items-center justify-center rounded-full active:bg-white/15"
          : "h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
      }
    >
      <Ionicons name="notifications-outline" size={24} color={onGradient ? WHITE : INK} />
      {unreadCount > 0 ? (
        <View
          className={
            onGradient
              ? "absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-card px-1"
              : "absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1"
          }
        >
          <Text
            className={
              onGradient
                ? "font-body-semibold text-xs text-primary"
                : "font-body-semibold text-xs text-on-primary"
            }
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
