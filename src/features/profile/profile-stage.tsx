import { useState, type ReactNode } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets, type EdgeInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Avatar } from "@/components/ui/avatar";
import type { Shrink } from "@/components/ui/page";
import { STAGE_SWITCH, StageSwitch } from "@/components/ui/stage-switch";

export type ProfilePart = "records" | "results" | "meets";

const PARTS = [
  { key: "records", label: "Records" },
  { key: "results", label: "Results" },
  { key: "meets", label: "Cubemeets" },
] as const;

const ROW = 46;
const LARGE = 84;
const SMALL = 40;
const SIDE = 20;
const FOOT = 22;

const topOf = (insets: EdgeInsets) => Math.max(insets.top + 4, 16);

// How high the stage still is when it has shrunk: the row with the small picture, and the switch.
export const lowStage = (insets: EdgeInsets) => topOf(insets) + ROW + 14 + STAGE_SWITCH + FOOT;

// The top of a profile: the picture, the name and what the person says, over the switch between the three
// parts. While the page scrolls, the picture gets small and moves to the left, with the name behind it.
export function ProfileStage({
  person,
  left,
  leftStays = false,
  right,
  part,
  onPart,
  shrink,
}: {
  // Null while it loads.
  person: {
    displayName: string;
    username: string | null;
    bio: string | null;
    avatarPath: string | null;
  } | null;
  left?: ReactNode;
  // The left one stays when the stage is small (Back); the picture stands right of it then.
  leftStays?: boolean;
  right?: ReactNode;
  part: ProfilePart;
  onPart: (part: ProfilePart) => void;
  shrink: Shrink;
}) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { shift, share } = shrink;
  const [width, setWidth] = useState(Math.min(640, window.width));
  const [rightWidth, setRightWidth] = useState(0);
  // Which of the two names can be read and which buttons can be tapped.
  const [small, setSmall] = useState(false);
  useAnimatedReaction(
    () => share.get() > 0.6,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setSmall, now);
    },
  );

  const smallAt = SIDE + (leftStays ? ROW + 12 : 0);
  // From the middle of the stage to its place in the row.
  const across = smallAt + SMALL / 2 - width / 2;

  const stays = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, shift.get()) }],
  }));
  const picture = useAnimatedStyle(() => {
    const now = share.get();
    return {
      transform: [
        { translateX: across * now },
        { translateY: Math.max(0, shift.get()) + ((ROW - LARGE) / 2) * now },
        { scale: 1 - (1 - SMALL / LARGE) * now },
      ],
    };
  });
  const words = useAnimatedStyle(() => ({
    opacity: interpolate(share.get(), [0, 0.3], [1, 0], Extrapolation.CLAMP),
  }));
  const smallName = useAnimatedStyle(() => ({
    opacity: interpolate(share.get(), [0.7, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const leftSide = useAnimatedStyle(() => ({
    opacity: leftStays ? 1 : interpolate(share.get(), [0, 0.35], [1, 0], Extrapolation.CLAMP),
  }));

  const username = person?.username ? "@" + person.username : null;
  return (
    <View
      className="w-full max-w-[640px] self-center"
      style={{ paddingTop: topOf(insets), paddingBottom: FOOT, pointerEvents: "box-none" }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      <Animated.View
        aria-hidden={small}
        importantForAccessibility={small ? "no-hide-descendants" : "auto"}
        style={[{ marginTop: LARGE, pointerEvents: "none" }, words]}
      >
        {person ? (
          <View className="items-center px-5 pt-3.5">
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              textBreakStrategy="simple"
              // The full width: measured by its letters, Android drops the last word.
              className="type-heading-dialog self-stretch text-center text-on-primary"
            >
              {person.displayName}
            </Text>
            {username ? (
              <Text className="type-body-small mt-0.5 text-center text-on-stage">{username}</Text>
            ) : null}
            {person.bio ? (
              <Text className="type-body-regular mt-3 max-w-[420px] text-center text-on-primary">
                {person.bio}
              </Text>
            ) : null}
          </View>
        ) : (
          <View className="h-[66px] items-center gap-2.5 pt-[18px]">
            <View className="h-5 w-40 rounded-full bg-on-primary/15" />
            <View className="h-3.5 w-24 rounded-full bg-on-primary/15" />
          </View>
        )}
      </Animated.View>
      <View className="px-5 pt-5">
        <StageSwitch options={PARTS} value={part} onChange={onPart} />
      </View>

      <Animated.View
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: topOf(insets),
            height: ROW,
            flexDirection: "row",
            alignItems: "flex-start",
            justifyContent: "space-between",
            paddingHorizontal: SIDE,
            pointerEvents: "box-none",
          },
          stays,
        ]}
      >
        <Animated.View
          aria-hidden={!leftStays && small}
          importantForAccessibility={!leftStays && small ? "no-hide-descendants" : "auto"}
          style={[{ pointerEvents: !leftStays && small ? "none" : "box-none" }, leftSide]}
        >
          {left}
        </Animated.View>
        <View
          style={{ pointerEvents: "box-none" }}
          onLayout={({ nativeEvent }) => setRightWidth(nativeEvent.layout.width)}
        >
          {right}
        </View>
        {person ? (
          <Animated.View
            aria-hidden={!small}
            importantForAccessibility={small ? "auto" : "no-hide-descendants"}
            style={[
              {
                position: "absolute",
                justifyContent: "center",
                top: 0,
                left: smallAt + SMALL + 12,
                right: SIDE + rightWidth + 8,
                height: ROW,
                pointerEvents: "none",
              },
              smallName,
            ]}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              className="type-heading-group text-on-primary"
            >
              {person.displayName}
            </Text>
          </Animated.View>
        ) : null}
      </Animated.View>

      <Animated.View
        style={[
          {
            position: "absolute",
            top: topOf(insets),
            left: (width - LARGE) / 2,
            pointerEvents: "none",
          },
          picture,
        ]}
      >
        {person ? (
          <Avatar name={person.displayName} path={person.avatarPath} size={LARGE} />
        ) : (
          <View className="h-[84px] w-[84px] rounded-full bg-on-primary/15" />
        )}
      </Animated.View>
    </View>
  );
}
