import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "./avatar";
import { rowDivider } from "./card";

export type RowPerson = {
  id: string;
  name: string;
  // Empty for a deleted account.
  username: string;
  avatarPath: string | null;
};

// A small word at the right of a person ("Creator", "Organizer", "Member"). The row's spoken label
// says it too, so screen readers skip the tag.
export function PersonTag({ label }: { label: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="rounded-full bg-primary/10 px-2.5 py-1"
    >
      <Text className="font-body-medium text-xs text-primary">{label}</Text>
    </View>
  );
}

// One person in a card: 44 px picture, name, @username and, at the right, whatever `right` holds.
// With `onPress` the person part is one button; the right side stays its own control.
export function PersonRow({
  person,
  isFirst,
  spokenExtra = "",
  hint = "Opens the profile.",
  below,
  right,
  onPress,
}: {
  person: RowPerson;
  isFirst: boolean;
  // Added to the spoken label, for example ", creator".
  spokenExtra?: string;
  // What a tap does, for screen readers.
  hint?: string;
  // Under the username (the events of a participant).
  below?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const label = person.name + (person.username ? ", @" + person.username : "") + spokenExtra;
  const info = (
    <>
      <Avatar name={person.name} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={2} className="font-body-medium text-base text-ink">
          {person.name}
        </Text>
        {person.username ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            {"@" + person.username}
          </Text>
        ) : null}
        {below}
      </View>
    </>
  );

  return (
    <View className={"min-h-[68px] flex-row items-center gap-3 px-4 py-3" + rowDivider(isFirst)}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          onPress={onPress}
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
