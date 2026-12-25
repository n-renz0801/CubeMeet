import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme/colors";

import { Avatar } from "./avatar";
import { rowDivider } from "./card";

export type RowPerson = {
  id: string;
  name: string;
  // Empty for a deleted account.
  username: string;
  avatarPath: string | null;
};

// A small word at the right of a person ("Creator", "Owner", "You"). The row's spoken label says it
// too, so screen readers skip the tag.
function PersonTag({ label }: { label: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="rounded-full bg-ink/[0.06] px-2.5 py-1"
    >
      <Text className="font-body-medium text-xs text-ink">{label}</Text>
    </View>
  );
}

// One person, the same everywhere: 44 px picture, name, @username and, at the right, a tag or the
// controls in `right`. With `onPress` the whole row is one button, or, beside controls, everything
// left of them. The arrow says that a tap opens a screen.
export function PersonRow({
  person,
  isFirst,
  spokenExtra = "",
  opens = "profile",
  below,
  tag,
  right,
  onPress,
}: {
  person: RowPerson;
  isFirst: boolean;
  // Added to the spoken label, for example the events of a participant.
  spokenExtra?: string;
  // What a tap does: opens the profile, or chooses this person on the same screen (no arrow).
  opens?: "profile" | "choice";
  // Under the username (the events of a participant).
  below?: ReactNode;
  tag?: string;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const label =
    person.name +
    (person.username ? ", @" + person.username : "") +
    (tag ? ", " + tag.toLowerCase() : "") +
    spokenExtra;
  const frame = "min-h-[68px] flex-row items-center gap-3 px-4 py-3" + rowDivider(isFirst);
  const hasRight = right !== undefined && right !== null;
  const info = (
    <>
      <Avatar name={person.name} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={2} className="font-body-medium text-base text-ink">
          {person.name}
        </Text>
        {person.username ? (
          <Text numberOfLines={1} className="font-body text-sm text-muted">
            {"@" + person.username}
          </Text>
        ) : null}
        {below}
      </View>
      {tag ? <PersonTag label={tag} /> : null}
    </>
  );
  const button = {
    accessibilityRole: "button" as const,
    accessibilityLabel: label,
    accessibilityHint: opens === "profile" ? "Opens the profile." : "Chooses this person.",
    onPress,
  };

  if (onPress && !hasRight) {
    return (
      <Pressable {...button} className={frame + " active:bg-ink/5"}>
        {info}
        {opens === "profile" ? (
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        ) : null}
      </Pressable>
    );
  }
  return (
    <View className={frame}>
      {onPress ? (
        <Pressable
          {...button}
          className="min-h-11 flex-1 flex-row items-center gap-3 active:opacity-70"
        >
          {info}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={label} className="flex-1 flex-row items-center gap-3">
          {info}
        </View>
      )}
      {right}
    </View>
  );
}
