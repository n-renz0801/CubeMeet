import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BellButton } from "./bell-button";

// Drawn top to bottom, between the first (too light) and second (too dark) versions, set by the
// owner on 9 Dec 2026. White text on the lightest end is about 4.5:1; do not go lighter without darkening the text.
export const HEADER_START = "#1B3FB8";
export const HEADER_END = "#3E6CF0";
// The white body panel below the header is pulled up by this much to make the rounded overlap.
export const HEADER_OVERLAP = 24;

type GradientHeaderProps = {
  // Optional: another person's profile has a back circle and no title.
  title?: string;
  // A bigger, heavier title for top-level tabs (the Cubemeets tab). Off by default.
  large?: boolean;
  // Draws a 44 px back circle at the left of the title row.
  onBack?: () => void;
  solidBack?: boolean;
  unreadCount?: number;
  showSettings?: boolean;
  // Set to false on screens that draw no bell (another person's profile).
  showBell?: boolean;
  // A pale circle with a navy bell and a red badge (the Cubemeets tab, owner request 9 Dec 2026).
  // Off by default: the other headers keep the white badge.
  paleBell?: boolean;
  // Extra content at the right end of the title row, left of the gear and the bell (the count
  // pill of the Friends screen).
  right?: ReactNode;
  // Drawn behind everything and cut off by the header's edges (the sticker grid of the community
  // page). The caller positions it absolutely and hides it from screen readers.
  decoration?: ReactNode;
  // Content under the title row (for example the person's picture and name).
  children?: ReactNode;
};

// The gradient header of Profile, Friends and another person's profile (approved 9 Dec 2026).
// It draws behind the status bar. The title row has the gear (optional) and the bell. The bell's
// unread badge is white with blue text, because a blue badge would vanish on the blue header.
export function GradientHeader({
  title,
  large = false,
  unreadCount: unreadCountProp,
  showSettings = false,
  showBell = true,
  solidBack = false,
  paleBell = false,
  onBack,
  right,
  decoration,
  children,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[HEADER_START, HEADER_END]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{
        paddingTop: insets.top + 8,
        paddingBottom: HEADER_OVERLAP + 16,
        overflow: "hidden",
      }}
    >
      {decoration}
      <View className="w-full max-w-[420px] self-center px-5">
        <View className="flex-row items-center justify-between">
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={onBack}
              hitSlop={2}
              className={
                solidBack
                  ? "h-11 w-11 items-center justify-center rounded-full bg-white active:bg-white/90"
                  : "h-11 w-11 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
              }
            >
              <Ionicons name="arrow-back" size={24} color={solidBack ? HEADER_START : "#FFFFFF"} />
            </Pressable>
          ) : null}
          {title ? (
            <Text
              accessibilityRole="header"
              numberOfLines={onBack ? 1 : undefined}
              className={
                onBack
                  ? "ml-3 flex-1 font-heading text-2xl text-on-primary"
                  : large
                    ? "font-heading-extrabold text-[34px] leading-[40px] text-on-primary"
                    : "font-heading text-2xl text-on-primary"
              }
            >
              {title}
            </Text>
          ) : null}
          <View className="flex-row items-center gap-1">
            {showSettings ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => router.push("/settings")}
                hitSlop={2}
                className="h-11 w-11 items-center justify-center rounded-full active:bg-white/15"
              >
                <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
              </Pressable>
            ) : null}
            {right}
            {showBell ? (
              <BellButton onGradient pale={paleBell} unreadCount={unreadCountProp} />
            ) : null}
          </View>
        </View>
        {children}
      </View>
    </LinearGradient>
  );
}
