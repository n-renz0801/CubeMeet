import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";

import { BellButton } from "./bell-button";

type AppHeaderProps = {
  // Left out only where the content under it carries the name (the Cubemeet and community pages).
  title?: string;
  // The big title of the three tabs.
  large?: boolean;
  // Draws the back arrow at the left of the title row.
  onBack?: () => void;
  showSettings?: boolean;
  showBell?: boolean;
  // Right end of the title row, left of the gear and the bell.
  right?: ReactNode;
  // Under the title row: stays in view with the header.
  children?: ReactNode;
};

// On web the tab bar floats over the top of the tab screens (the ones without Back).
const TAB_BAR_ROOM = Platform.OS === "web" ? 64 : 0;

// The one header of the app: white, an ink title, and a hairline that parts it from the content. It
// never scrolls away, so the title and Back are always in view.
export function AppHeader({
  title,
  large = false,
  onBack,
  showSettings = false,
  showBell = false,
  right,
  children,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="border-b border-ink/10 bg-card pb-3"
      style={{ paddingTop: insets.top + (onBack ? 0 : TAB_BAR_ROOM) + 8 }}
    >
      <View className="w-full max-w-[560px] self-center px-4">
        <View className="min-h-[44px] flex-row items-center">
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={onBack}
              className="-ml-2.5 mr-1 h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
            >
              <Ionicons name="arrow-back" size={24} color={colors.ink} />
            </Pressable>
          ) : null}
          {title ? (
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              maxFontSizeMultiplier={1.3}
              className={
                "flex-1 font-heading-extrabold text-ink " + (large ? "text-xl" : "text-lg")
              }
            >
              {title}
            </Text>
          ) : (
            <View className="flex-1" />
          )}
          <View className="flex-row items-center gap-1 pl-2">
            {right}
            {showSettings ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => router.push("/settings")}
                className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
              >
                <Ionicons name="settings-outline" size={24} color={colors.ink} />
              </Pressable>
            ) : null}
            {showBell ? <BellButton /> : null}
          </View>
        </View>
        {children}
      </View>
    </View>
  );
}
