import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";

import type { Person, SearchPerson } from "./friends-list-api";
import type { FriendAction } from "./people-api";

// Same values as the `ink`, `on-primary`, `primary`, `success` and `gray-600` tokens (icons and the
// spinner need plain color strings).
const INK = "#151A24";
const ON_PRIMARY = "#FFFFFF";
const PRIMARY = "#2457F5";
const SUCCESS = "#17803D";
const GRAY = "#4B5563";

type IconName = ComponentProps<typeof Ionicons>["name"];

function dividerFor(isFirst: boolean): string {
  return isFirst ? "" : " border-t border-ink/[0.08]";
}

function describe(person: Person): string {
  return person.username ? person.displayName + ", @" + person.username : person.displayName;
}

// The name and the @username, cut to one line each.
function Names({ person }: { person: Person }) {
  return (
    <View className="flex-1">
      <Text numberOfLines={1} className="font-body-medium text-base text-ink">
        {person.displayName}
      </Text>
      {person.username ? (
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          @{person.username}
        </Text>
      ) : null}
    </View>
  );
}

// The picture and the names: one 44 px high tap area that opens the person's profile.
function OpenArea({
  person,
  label,
  onOpen,
  children,
}: {
  person: Person;
  label: string;
  onOpen: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens their profile"
      onPress={onOpen}
      className="min-h-[44px] flex-1 flex-row items-center gap-3"
    >
      <Avatar name={person.displayName} path={person.avatarPath} size={44} />
      <Names person={person} />
      {children}
    </Pressable>
  );
}

type RowButtonProps = {
  label: string;
  accessibilityLabel: string;
  tone: "primary" | "tonal";
  icon?: IconName;
  loading: boolean;
  // Another action is running: dimmed and not pressable.
  disabled: boolean;
  onPress: () => void;
};

// The small text button of a row (Add, Accept, Cancel): 44 px high, and wide enough that the
// spinner does not make the row jump.
function RowButton({
  label,
  accessibilityLabel,
  tone,
  icon,
  loading,
  disabled,
  onPress,
}: RowButtonProps) {
  const primary = tone === "primary";
  const fill = primary ? "bg-primary active:opacity-90" : "bg-primary/10 active:bg-primary/20";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: loading, disabled }}
      onPress={loading || disabled ? undefined : onPress}
      className={
        "min-h-[44px] min-w-[88px] flex-row items-center justify-center gap-2 rounded-lg px-4 " +
        fill +
        (disabled ? " opacity-60" : "")
      }
    >
      {loading ? (
        <ActivityIndicator color={primary ? ON_PRIMARY : PRIMARY} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={primary ? ON_PRIMARY : PRIMARY} /> : null}
          <Text
            className={
              primary
                ? "font-body-medium text-base text-on-primary"
                : "font-body-medium text-base text-primary"
            }
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

type IconCircleProps = {
  label: string;
  icon: IconName;
  tone: "primary" | "light";
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
};

// A 44 px round icon button (Accept and Decline on a received request). It has no visible text,
// so it always carries a spoken label.
function IconCircle({ label, icon, tone, loading, disabled, onPress }: IconCircleProps) {
  const primary = tone === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={loading || disabled ? undefined : onPress}
      className={
        "h-11 w-11 items-center justify-center rounded-full " +
        (primary ? "bg-primary active:opacity-90" : "bg-card active:bg-primary/10") +
        (disabled ? " opacity-60" : "")
      }
    >
      {loading ? (
        <ActivityIndicator color={primary ? ON_PRIMARY : INK} />
      ) : (
        <Ionicons name={icon} size={24} color={primary ? ON_PRIMARY : INK} />
      )}
    </Pressable>
  );
}

type ActionRowProps = {
  person: Person;
  isFirst: boolean;
  // The action running for THIS person, if any.
  busyAction: FriendAction | null;
  // Some action is running (for anyone): every other button is dimmed.
  locked: boolean;
  onOpen: () => void;
};

// A request you received (picture p4-05): picture, names, then a blue check (Accept) and a white
// X (Decline), both 44 px. Tapping the picture or names opens the profile.
export function ReceivedRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onAccept,
  onDecline,
}: ActionRowProps & { onAccept: () => void; onDecline: () => void }) {
  return (
    <View className={"flex-row items-center gap-3 px-4 py-3" + dividerFor(isFirst)}>
      <OpenArea
        person={person}
        label={describe(person) + ", wants to be your friend"}
        onOpen={onOpen}
      />
      <IconCircle
        label={"Accept request from " + person.displayName}
        icon="checkmark"
        tone="primary"
        loading={busyAction === "accept"}
        disabled={locked && busyAction !== "accept"}
        onPress={onAccept}
      />
      <IconCircle
        label={"Decline request from " + person.displayName}
        icon="close"
        tone="light"
        loading={busyAction === "decline"}
        disabled={locked && busyAction !== "decline"}
        onPress={onDecline}
      />
    </View>
  );
}

// A request you sent: picture, names and a tonal Cancel button.
export function SentRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onCancel,
}: ActionRowProps & { onCancel: () => void }) {
  return (
    <View className={"flex-row items-center gap-3 px-4 py-3" + dividerFor(isFirst)}>
      <OpenArea person={person} label={describe(person) + ", request sent"} onOpen={onOpen} />
      <RowButton
        label="Cancel"
        accessibilityLabel={"Cancel request to " + person.displayName}
        tone="tonal"
        loading={busyAction === "cancel"}
        disabled={locked && busyAction !== "cancel"}
        onPress={onCancel}
      />
    </View>
  );
}

// A friend: the whole row is one tap target that opens the profile, with a chevron.
export function FriendRow({
  person,
  isFirst,
  isYou = false,
  onOpen,
}: {
  person: Person;
  isFirst: boolean;
  // The row is the signed-in person (in someone else's list of friends): shows a "You" chip.
  isYou?: boolean;
  onOpen: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isYou ? describe(person) + ", you" : describe(person)}
      accessibilityHint="Opens their profile"
      onPress={onOpen}
      className={
        "min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-primary/5" +
        dividerFor(isFirst)
      }
    >
      <Avatar name={person.displayName} path={person.avatarPath} size={44} />
      <Names person={person} />
      {isYou ? (
        <View className="rounded-full bg-primary/10 px-2.5 py-0.5">
          <Text className="font-body-medium text-sm text-primary">You</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={20} color={GRAY} />
    </Pressable>
  );
}

// A search result (picture p4-06). On the right: Add (tonal) when you are not connected, a gray
// "Sent" when you sent a request (the request is cancelled from the Sent tab or the profile), a
// primary Accept when they sent you one, and a green "Friends" with a check when you are friends.
// Sent and Friends are plain text, not buttons; they are read as part of the row.
export function SearchRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onAdd,
  onAccept,
}: ActionRowProps & { person: SearchPerson; onAdd: () => void; onAccept: () => void }) {
  const status =
    person.relationship === "request_sent"
      ? ", request sent"
      : person.relationship === "friends"
        ? ", friends"
        : person.relationship === "request_received"
          ? ", wants to be your friend"
          : "";

  let right: ReactNode;
  if (person.relationship === "none") {
    right = (
      <RowButton
        label="Add"
        icon="person-add-outline"
        accessibilityLabel={"Add " + person.displayName + " as a friend"}
        tone="tonal"
        loading={busyAction === "send"}
        disabled={locked && busyAction !== "send"}
        onPress={onAdd}
      />
    );
  } else if (person.relationship === "request_received") {
    right = (
      <RowButton
        label="Accept"
        accessibilityLabel={"Accept request from " + person.displayName}
        tone="primary"
        loading={busyAction === "accept"}
        disabled={locked && busyAction !== "accept"}
        onPress={onAccept}
      />
    );
  } else if (person.relationship === "request_sent") {
    right = (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="min-h-[44px] flex-row items-center gap-1 pr-2"
      >
        <Ionicons name="time-outline" size={20} color={GRAY} />
        <Text className="font-body text-base text-gray-600">Sent</Text>
      </View>
    );
  } else {
    right = (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="min-h-[44px] flex-row items-center gap-1 pr-2"
      >
        <Ionicons name="checkmark" size={20} color={SUCCESS} />
        <Text className="font-body-medium text-base text-success">Friends</Text>
      </View>
    );
  }

  return (
    <View className={"flex-row items-center gap-3 px-4 py-3" + dividerFor(isFirst)}>
      <OpenArea person={person} label={describe(person) + status} onOpen={onOpen} />
      {right}
    </View>
  );
}
