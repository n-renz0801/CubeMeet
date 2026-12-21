import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";

import type { OrganizerPerson } from "./organizers-api";

// Small pieces shared by the Organizers screen and the Add an organizer sheet.

// Plain color strings (styles need them): the header navy and the tag colors of the Cubemeet page.
const NAVY = "#1B3FB8";
const TAG_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";

// The pale blue "Creator" tag. The row's spoken label already says "creator".
export function CreatorTag() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="rounded-full px-2.5 py-1"
      style={{ backgroundColor: TAG_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
    >
      <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
        Creator
      </Text>
    </View>
  );
}

// One person: 44 px picture, name (up to 3 lines), @username and, at the right, whatever `right`
// holds. With `onPress` the person part opens the profile; the right side is its own control.
export function PersonRow({
  person,
  isFirst,
  creator = false,
  right,
  below,
  spokenExtra = "",
  onPress,
}: {
  person: OrganizerPerson;
  isFirst: boolean;
  creator?: boolean;
  right?: ReactNode;
  // Shown under the username (the Participants screen puts the event icons here), and what the
  // row's spoken label adds for it.
  below?: ReactNode;
  spokenExtra?: string;
  onPress?: () => void;
}) {
  const label = person.name + ", @" + person.username + (creator ? ", creator" : "") + spokenExtra;
  const info = (
    <>
      <Avatar name={person.name} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={3} className="font-body-medium text-base text-ink">
          {person.name}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {"@" + person.username}
        </Text>
        {below}
      </View>
    </>
  );

  return (
    <View
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label + ". Opens the profile."}
          onPress={onPress}
          className="min-h-11 flex-1 flex-row items-center gap-3 active:opacity-80"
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
