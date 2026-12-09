import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";

import { formatNotificationTime } from "./notification-time";
import type { NotificationItem } from "./notifications-api";

// Same values as the `error` and `gray-600` tokens (icons need plain color strings).
const ERROR = "#C62828";
const GRAY = "#4B5563";

function describe(type: string): string {
  if (type === "friend_request_received") return "sent you a friend request";
  if (type === "friend_request_accepted") return "accepted your friend request";
  return "sent you a notification";
}

type NotificationRowProps = {
  item: NotificationItem;
  isFirst: boolean;
  // The row is open and shows Delete and Cancel. Only one row is open at a time.
  expanded: boolean;
  // A tap on the row (marks it read).
  onOpen: () => void;
  // The "..." button.
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onDelete: () => void;
};

// One notification (approved picture p4-02): a 44 px picture, the sender's name in bold followed
// by the text, the time, and for an unread row a tint, a blue dot and a 44 px "..." button. The
// "..." opens Delete and Cancel inside the row. An open row keeps its tint and hides the dot and
// the "..." button without giving up their space, so the text does not re-wrap.
export function NotificationRow({
  item,
  isFirst,
  expanded,
  onOpen,
  onOpenMenu,
  onCloseMenu,
  onDelete,
}: NotificationRowProps) {
  const name = item.actor?.displayName ?? "Someone";
  const text = describe(item.type);
  const time = formatNotificationTime(item.createdAt);
  const unread = item.readAt === null;
  const tone = unread ? "bg-primary/10" : "bg-card";
  const divider = isFirst ? "" : " border-t border-ink/[0.08]";

  return (
    <View className={tone + divider}>
      <View className="flex-row items-center px-4 py-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name + " " + text + ", " + time}
          accessibilityHint={unread ? "Marks it as read" : undefined}
          onPress={onOpen}
          className="min-h-[44px] flex-1 flex-row items-center gap-3"
        >
          <Avatar name={name} path={item.actor?.avatarPath} size={44} />
          <View className="flex-1">
            <Text className="font-body text-base leading-6 text-ink">
              <Text className="font-body-semibold">{name}</Text> {text}
            </Text>
            <Text className="font-body text-sm text-gray-600">{time}</Text>
          </View>
        </Pressable>
        {/* The dot and the "..." button keep their space while the row is open (hidden, not
            removed), so the text wraps the same way and nothing jumps. */}
        <View
          className={expanded ? "flex-row items-center opacity-0" : "flex-row items-center"}
          pointerEvents={expanded ? "none" : "auto"}
          accessibilityElementsHidden={expanded}
          importantForAccessibility={expanded ? "no-hide-descendants" : "auto"}
        >
          {unread ? (
            <View
              accessible
              accessibilityLabel="Unread"
              className="ml-3 h-2.5 w-2.5 rounded-full bg-primary"
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More options"
            onPress={onOpenMenu}
            className="ml-1 h-11 w-11 items-center justify-center rounded-full active:bg-ink/5"
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={GRAY} />
          </Pressable>
        </View>
      </View>
      {expanded ? (
        <View className="flex-row items-center gap-2 pb-3 pl-[72px] pr-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete notification"
            onPress={onDelete}
            className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-lg bg-error/10 px-4 active:bg-error/20"
          >
            <Ionicons name="trash-outline" size={20} color={ERROR} />
            <Text className="font-body-medium text-base text-error">Delete</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            onPress={onCloseMenu}
            className="min-h-[44px] items-center justify-center rounded-lg px-4 active:bg-primary/10"
          >
            <Text className="font-body-medium text-base text-primary">Cancel</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
