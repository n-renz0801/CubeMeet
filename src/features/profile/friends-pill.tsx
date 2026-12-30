import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { RoundButton } from "@/components/ui/round-button";
import type { FriendPreview } from "@/features/friends/people-api";
import { TABULAR } from "@/theme/tabular";

// How many faces fit between the edge of the page and the picture in the middle, up to three.
function facesThatFit(pageWidth: number, digits: number) {
  const room = Math.min(640, pageWidth) / 2 - 20 - 42 - 6;
  const first = 61 + 10 * digits;
  return Math.max(1, Math.min(3, 1 + Math.floor((room - first) / 24)));
}

// How many people wait for an answer, at the corner of the pill. Orange: it waits for you.
function Waiting({ count }: { count: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="absolute -right-[5px] -top-[5px] h-5 min-w-[20px] items-center justify-center rounded-full bg-live px-1"
      style={{ pointerEvents: "none" }}
    >
      <Text allowFontScaling={false} style={TABULAR} className="type-label-mark text-ink">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}

// The way to someone's friends, on the stage: three faces and how many there are.
export function FriendsPill({
  friends,
  count,
  requests = 0,
  owner,
  onPress,
}: {
  // The newest ones.
  friends: FriendPreview[];
  count: number;
  requests?: number;
  // Whose friends, when they are not yours.
  owner?: string;
  onPress: () => void;
}) {
  const { width } = useWindowDimensions();
  if (count === 0) {
    // Someone else without friends has nothing to open.
    if (owner !== undefined) return null;
    return (
      <View>
        <RoundButton
          icon="addperson"
          kind="glass"
          label={requests > 0 ? "Friends, " + requests + " waiting for you" : "Find friends"}
          onPress={onPress}
        />
        {requests > 0 ? <Waiting count={requests} /> : null}
      </View>
    );
  }
  const total = count.toLocaleString("en-US");
  const spoken = [
    owner === undefined
      ? total + (count === 1 ? " friend" : " friends")
      : owner + "\u2019s friends, " + total,
    requests > 0 ? requests + (requests === 1 ? " request" : " requests") + " waiting for you" : "",
  ];
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken.filter(Boolean).join(", ")}
        onPress={onPress}
        className="h-[46px] flex-row items-center gap-2 rounded-full border border-on-primary/20 bg-on-primary/15 pl-[9px] pr-3.5 active:bg-on-primary/30"
      >
        <View className="flex-row">
          {friends.slice(0, facesThatFit(width, total.length)).map((person, index) => (
            <View
              key={person.id}
              className="rounded-full"
              // The light edge tells the faces apart where they cover each other.
              style={index === 0 ? undefined : { marginLeft: -4 }}
            >
              <View className="rounded-full border border-primary">
                <Avatar name={person.displayName} path={person.avatarPath} size={26} />
              </View>
            </View>
          ))}
        </View>
        <Text
          maxFontSizeMultiplier={1.2}
          style={TABULAR}
          className="type-label-control text-on-primary"
        >
          {total}
        </Text>
      </Pressable>
      {requests > 0 ? <Waiting count={requests} /> : null}
    </View>
  );
}
