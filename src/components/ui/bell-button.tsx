import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

// Same values as the `ink` and `on-primary` tokens in tailwind.config.js (Ionicons needs plain
// color strings).
const INK = "#151A24";
const WHITE = "#FFFFFF";
// The pale bell (Cubemeets header): header navy on a pale blue circle, and a red badge with white
// text (about 4.8 to 1).
const NAVY = "#1B3FB8";
const PALE_FILL = "#E8EDFC";
const BADGE_RED = "#DC2626";

type BellButtonProps = {
  // True on the blue gradient header: white bell, white badge with blue text. Otherwise the bell
  // is ink and the badge is blue with white text.
  onGradient?: boolean;
  // A pale circle with a navy bell and a red badge, for the Cubemeets header (owner request,
  // 9 Dec 2026). Wins over `onGradient`.
  pale?: boolean;
  // Shows this count instead of the live one (the live count comes from the notifications
  // provider).
  unreadCount?: number;
};

// The bell that opens the Notifications screen, with the unread badge. One component for every
// header: ScreenHeader, GradientHeader and the Communities list.
export function BellButton({
  onGradient = false,
  pale = false,
  unreadCount: unreadCountProp,
}: BellButtonProps) {
  const liveUnread = useUnreadNotifications().unreadCount;
  const unreadCount = unreadCountProp ?? liveUnread;
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";
  const count = unreadCount > 99 ? "99+" : unreadCount;

  if (pale) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => router.push("/notifications")}
        hitSlop={2}
        style={{ backgroundColor: PALE_FILL }}
        className="h-11 w-11 items-center justify-center rounded-full active:opacity-80"
      >
        <Ionicons name="notifications-outline" size={24} color={NAVY} />
        {unreadCount > 0 ? (
          <View
            style={{ backgroundColor: BADGE_RED }}
            className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full px-1"
          >
            <Text className="font-body-semibold text-xs text-on-primary">{count}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  }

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
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
