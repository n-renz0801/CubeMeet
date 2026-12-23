import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, type ComponentProps, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GradientHeader, HEADER_OVERLAP } from "./gradient-header";

// The `primary` token (Ionicons needs a plain color string).
const PRIMARY = "#2457F5";

// A pushed screen with the gradient header: back circle, title, then the scrolling sheet.
export function GradientScreen({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title={title} onBack={goBack} showBell={false} />
      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{children}</View>
      </ScrollView>
    </View>
  );
}

// A section heading on the sheet, with a filled icon.
export function SheetHeading({
  icon,
  title,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
}) {
  return (
    <View className="mb-3 flex-row items-center gap-2 px-1">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
    </View>
  );
}
