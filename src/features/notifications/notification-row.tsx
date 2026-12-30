import { View } from "react-native";

import { AnswerButtons } from "@/components/ui/answer-buttons";
import { Avatar } from "@/components/ui/avatar";
import type { IconName } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { CommunitySquare } from "@/features/communities/community-square";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { colors } from "@/theme/colors";

import { textOf, type NotificationText } from "./notification-text";
import { formatNotificationTime, shortNotificationTime } from "./notification-time";
import type { NotificationItem } from "./notifications-api";

function markOf(mark: NotificationText["mark"], item: NotificationItem) {
  if (mark === "person") {
    const name = item.actor?.displayName ?? "Someone";
    return { picture: <Avatar name={name} path={item.actor?.avatarPath} size={44} /> };
  }
  if (mark === "community") {
    return { picture: <CommunitySquare name={item.communityName ?? "A community"} /> };
  }
  if (mark === "event") {
    return item.eventCode
      ? { symbol: <EventIcon code={item.eventCode} size={26} color={colors.primary} hidden /> }
      : { icon: "meets" as const };
  }
  return { icon: mark satisfies IconName };
}

// One notification. One that waits for an answer has a cross and a check, all others the time, with a dot
// while it is new.
export function NotificationRow({
  item,
  answering,
  locked,
  last,
  onOpen,
  onAnswer,
}: {
  item: NotificationItem;
  // The answer that is being sent.
  answering: "accept" | "decline" | null;
  // An answer to another one is being sent.
  locked: boolean;
  last: boolean;
  onOpen: () => void;
  onAnswer: (accept: boolean) => void;
}) {
  const { mark, title, detail } = textOf(item);
  const waits = item.action?.status === "pending";
  const fresh = item.readAt === null;
  const spoken = [title, detail, formatNotificationTime(item.createdAt), fresh ? "new" : null]
    .filter(Boolean)
    .join(", ");

  return (
    <View className="px-5">
      <ListRow
        {...markOf(mark, item)}
        title={title}
        detail={detail ?? undefined}
        value={waits ? undefined : shortNotificationTime(item.createdAt)}
        fresh={fresh && !waits}
        right={
          waits ? (
            <AnswerButtons
              acceptLabel={"Accept, " + title}
              declineLabel={"Decline, " + title}
              busy={answering}
              locked={locked}
              onAccept={() => onAnswer(true)}
              onDecline={() => onAnswer(false)}
            />
          ) : undefined
        }
        onPress={onOpen}
        arrow={false}
        last={last}
        accessibilityLabel={spoken}
      />
    </View>
  );
}
