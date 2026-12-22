import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactElement } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import { formatNotificationTime } from "./notification-time";
import type { ActionKind, ActionStatus, NotificationItem } from "./notifications-api";

// Same values as the `error`, `primary` and `gray-600` tokens (icons need plain color strings).
const ERROR = "#C62828";
const GRAY = "#4B5563";
const PRIMARY = "#2457F5";
// Status chips: green for a yes, gray for everything else (the text says it, color is not alone).
const OK_FILL = "#E3F4E8";
const OK_TEXT = "#17623A";
const NO_FILL = "#ECEEF2";
const NO_TEXT = "#3B4458";

// The text after the sender's name. `withCommunity` means the community name follows it.
function describe(
  type: string,
  eventName: string | null,
  roundNumber: number | null,
): { text: string; withCommunity: boolean; withCubemeet?: boolean } {
  if (type === "friend_request_received") {
    return { text: "sent you a friend request", withCommunity: false };
  }
  if (type === "friend_request_accepted") {
    return { text: "accepted your friend request", withCommunity: false };
  }
  if (type === "community_invitation_received") {
    return { text: "invited you to join", withCommunity: true };
  }
  if (type === "community_transfer_received") {
    return { text: "offered you ownership of", withCommunity: true };
  }
  if (type === "organizer_appointed") {
    return { text: "appointed you as an organizer of", withCommunity: false, withCubemeet: true };
  }
  if (type === "ownership_offer_received") {
    return { text: "offered you ownership of", withCommunity: false, withCubemeet: true };
  }
  if (type === "ownership_offer_accepted") {
    return {
      text: "accepted. You are now an organizer of",
      withCommunity: false,
      withCubemeet: true,
    };
  }
  if (type === "ownership_offer_declined") {
    return { text: "declined your offer for", withCommunity: false, withCubemeet: true };
  }
  if (type === "registration_confirmed") {
    return { text: "You\u2019re registered for", withCommunity: false, withCubemeet: true };
  }
  if (type === "participant_withdrew") {
    return { text: "withdrew from", withCommunity: false, withCubemeet: true };
  }
  if (type === "registration_deadline_changed") {
    return {
      text: "changed the registration deadline for",
      withCommunity: false,
      withCubemeet: true,
    };
  }
  if (type === "event_withdrew") {
    const text = "dropped " + (eventName ?? "an event") + " in";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "event_removed") {
    const text = (eventName ?? "An event") + " was removed from";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "event_ended") {
    const text = (eventName ?? "An event") + " ended in";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "event_reopened") {
    const text = (eventName ?? "An event") + " was reopened in";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "removed_from_event") {
    const text = "You were removed from " + (eventName ?? "an event") + " in";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "advanced_to_round") {
    const text = "You advanced to Round " + roundNumber + " in";
    return { text, withCommunity: false, withCubemeet: true };
  }
  if (type === "removed_from_cubemeet") {
    return { text: "You were removed from", withCommunity: false, withCubemeet: true };
  }
  return { text: "sent you a notification", withCommunity: false };
}

// The chip that replaces Accept and Decline once the request is answered or closed.
function statusText(kind: ActionKind, status: ActionStatus): string {
  if (status === "accepted") {
    if (kind === "invitation") return "Joined";
    if (kind === "transfer") return "You\u2019re the owner";
    if (kind === "ownership") return "You\u2019re the creator";
    return "Now friends";
  }
  if (status === "declined") return "Declined";
  if (status === "withdrawn") return "Withdrawn";
  return "Request closed";
}

// The small circle on the avatar that says what kind of notification it is.
function TypeBadge({ type }: { type: string }) {
  let icon: ReactElement | null = null;
  let fill = PRIMARY;
  if (type === "community_invitation_received") {
    icon = <Ionicons name="mail" size={11} color="#FFFFFF" />;
  } else if (type === "community_transfer_received") {
    icon = <MaterialCommunityIcons name="crown" size={12} color="#FFFFFF" />;
  } else if (type === "friend_request_received") {
    icon = <Ionicons name="person-add" size={11} color="#FFFFFF" />;
  } else if (type === "friend_request_accepted") {
    icon = <Ionicons name="checkmark" size={12} color="#FFFFFF" />;
    fill = OK_TEXT;
  } else if (type === "ownership_offer_received") {
    icon = <MaterialCommunityIcons name="crown" size={12} color="#FFFFFF" />;
  } else if (type === "ownership_offer_accepted") {
    icon = <Ionicons name="checkmark" size={12} color="#FFFFFF" />;
    fill = OK_TEXT;
  } else if (type === "ownership_offer_declined") {
    icon = <Ionicons name="close" size={12} color="#FFFFFF" />;
    fill = NO_TEXT;
  } else if (type === "organizer_appointed") {
    icon = <Ionicons name="ribbon" size={11} color="#FFFFFF" />;
  } else if (type === "participant_withdrew" || type === "event_withdrew") {
    icon = <Ionicons name="exit" size={11} color="#FFFFFF" />;
    fill = NO_TEXT;
  } else if (type === "registration_deadline_changed") {
    icon = <Ionicons name="time" size={11} color="#FFFFFF" />;
  }
  if (!icon) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="absolute -bottom-1 -right-1 h-5 w-5 items-center justify-center rounded-full border-2 border-card"
      style={{ backgroundColor: fill }}
    >
      {icon}
    </View>
  );
}

type NotificationRowProps = {
  item: NotificationItem;
  isFirst: boolean;
  // The row is open and shows Delete and Cancel. Only one row is open at a time.
  expanded: boolean;
  // A tap on the row (marks it read and opens the sender's profile or the community).
  onOpen: () => void;
  // The "..." button.
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onDelete: () => void;
  // Accept (true) or Decline (false) on a row that asks for an answer.
  onAnswer: (accept: boolean) => void;
};

// One notification (approved pictures p4-02 and p3e-06, and the inline-action mockup approved on
// 9 Dec 2026): a 44 px picture with a type badge, the sender's name in bold followed by the text
// (and, for the community types, the community name in bold), the time, and for an unread row a
// tint, a blue dot and a 44 px "..." button. A row that asks for an answer shows Accept and
// Decline under the text; once answered or closed it shows a status chip instead. The "..." opens
// Delete and Cancel inside the row. An open row keeps its tint and hides the dot and the "..."
// button without giving up their space, so the text does not re-wrap.
export function NotificationRow({
  item,
  isFirst,
  expanded,
  onOpen,
  onOpenMenu,
  onCloseMenu,
  onDelete,
  onAnswer,
}: NotificationRowProps) {
  const name = item.actor?.displayName ?? "Someone";
  // Your own registration has no sender: the row starts with the text and shows an icon.
  const eventRemoval = item.type === "event_removed" || item.type === "removed_from_event";
  const removal = item.type === "removed_from_cubemeet" || eventRemoval;
  const eventStateIcon =
    item.type === "event_ended" ? "flag" : item.type === "event_reopened" ? "lock-open" : null;
  const advanced = item.type === "advanced_to_round";
  const noActor =
    item.type === "registration_confirmed" || advanced || removal || eventStateIcon !== null;
  const { text, withCommunity, withCubemeet } = describe(
    item.type,
    item.eventName,
    item.roundNumber,
  );
  const community = withCommunity ? (item.communityName ?? "a community") : null;
  const cubemeet = withCubemeet ? (item.cubemeetName ?? "a Cubemeet") : null;
  // The name after the text (the community or the Cubemeet); bold when it is a real name.
  const target = community ?? cubemeet;
  const targetIsName = withCommunity ? item.communityName !== null : item.cubemeetName !== null;
  const time = formatNotificationTime(item.createdAt);
  const unread = item.readAt === null;
  const tone = unread ? "bg-primary/10" : "bg-card";
  const divider = isFirst ? "" : " border-t border-ink/[0.08]";
  const action = item.action;
  const status =
    action && action.status !== "pending" ? statusText(action.kind, action.status) : null;
  const good = action?.status === "accepted";

  return (
    <View className={tone + divider}>
      <View className="flex-row items-center px-4 py-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            (noActor ? "" : name + " ") +
            text +
            (target ? " " + target : "") +
            ", " +
            time +
            (status ? ", " + status : "")
          }
          accessibilityHint={unread ? "Marks it as read" : undefined}
          onPress={onOpen}
          className="min-h-[44px] flex-1 flex-row items-center gap-3"
        >
          <View>
            {noActor ? (
              <View
                className={
                  removal
                    ? "h-11 w-11 items-center justify-center rounded-full bg-ink/[0.07]"
                    : "h-11 w-11 items-center justify-center rounded-full bg-primary/10"
                }
              >
                <Ionicons
                  name={
                    eventStateIcon ??
                    (advanced
                      ? "arrow-up-circle"
                      : eventRemoval
                        ? "remove-circle"
                        : removal
                          ? "person-remove"
                          : "ticket")
                  }
                  size={22}
                  color={removal ? NO_TEXT : PRIMARY}
                />
              </View>
            ) : (
              <Avatar name={name} path={item.actor?.avatarPath} size={44} />
            )}
            <TypeBadge type={item.type} />
          </View>
          <View className="flex-1">
            <Text className="font-body text-base leading-6 text-ink">
              {noActor ? null : (
                <>
                  <Text className="font-body-semibold">{name}</Text>{" "}
                </>
              )}
              {text}
              {target ? (
                <> {targetIsName ? <Text className="font-body-semibold">{target}</Text> : target}</>
              ) : null}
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
      {action && action.status === "pending" ? (
        <View className="flex-row gap-2 pb-3 pl-[72px] pr-4">
          <View className="flex-1">
            <Button label="Accept" variant="primary" onPress={() => onAnswer(true)} />
          </View>
          <View className="flex-1">
            <Button label="Decline" variant="tonal" onPress={() => onAnswer(false)} />
          </View>
        </View>
      ) : null}
      {status ? (
        <View className="items-start pb-3 pl-[72px] pr-4">
          <View
            accessible
            accessibilityLabel={status}
            className="flex-row items-center gap-1.5 rounded-full py-1 pl-2 pr-3"
            style={{ backgroundColor: good ? OK_FILL : NO_FILL }}
          >
            <Ionicons
              name={
                good
                  ? "checkmark-circle-outline"
                  : action?.status === "declined"
                    ? "close-circle-outline"
                    : "remove-circle-outline"
              }
              size={16}
              color={good ? OK_TEXT : NO_TEXT}
            />
            <Text className="font-body-medium text-sm" style={{ color: good ? OK_TEXT : NO_TEXT }}>
              {status}
            </Text>
          </View>
        </View>
      ) : null}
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
