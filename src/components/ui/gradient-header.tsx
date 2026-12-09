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
  title: string;
  unreadCount?: number;
  showSettings?: boolean;
  // Content under the title row (for example the person's picture and name).
  children?: ReactNode;
};

// The gradient header of Profile, Friends and another person's profile (approved 9 Dec 2026).
// It draws behind the status bar. The title row has the gear (optional) and the bell. The bell's
// unread badge is white with blue text, because a blue badge would vanish on the blue header.
export function GradientHeader({
  title,
  unreadCount: unreadCountProp,
  showSettings = false,
  children,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[HEADER_START, HEADER_END]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{ paddingTop: insets.top + 8, paddingBottom: HEADER_OVERLAP + 16 }}
    >
      <View className="w-full max-w-[420px] self-center px-5">
        <View className="flex-row items-center justify-between">
          <Text accessibilityRole="header" className="font-heading text-2xl text-on-primary">
            {title}
          </Text>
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
            <BellButton onGradient unreadCount={unreadCountProp} />
          </View>
        </View>
        {children}
      </View>
    </LinearGradient>
  );
}
