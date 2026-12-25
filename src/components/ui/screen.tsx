import { router, useFocusEffect, type Href } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, type ReactNode } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";

import { GradientHeader, HEADER_OVERLAP } from "./gradient-header";

// The blue header sits behind the status bar, so its icons are white while such a screen is shown.
export function useLightStatusBar() {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );
}

// Back to where the person came from, or to `fallback` when the screen was opened directly.
export function goBackOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

type ScreenProps = {
  title?: string;
  // The big title of the three tabs.
  large?: boolean;
  // Draws the back circle. Tabs leave it out.
  onBack?: () => void;
  // The bell, only on the tabs.
  showBell?: boolean;
  showSettings?: boolean;
  // Right end of the title row: the Manage or More button, or a "+".
  headerRight?: ReactNode;
  // Under the title row, on the blue.
  headerContent?: ReactNode;
  headerDecoration?: ReactNode;
  // Stays in view under the content: the main action of the screen.
  footer?: ReactNode;
  // Pull to refresh.
  refreshing?: boolean;
  onRefresh?: () => void;
  // The content starts at the top again when this changes (the step of a form).
  scrollKey?: string;
  children: ReactNode;
};

// The frame of every in-app screen: the blue header, the sheet pulled up over it, one centered
// column, and an optional footer with the main action.
export function Screen({
  title,
  large = false,
  onBack,
  showBell = false,
  showSettings = false,
  headerRight,
  headerContent,
  headerDecoration,
  footer,
  refreshing = false,
  onRefresh,
  scrollKey,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  useLightStatusBar();

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader
        title={title}
        large={large}
        onBack={onBack}
        showBell={showBell}
        showSettings={showSettings}
        right={headerRight}
        decoration={headerDecoration}
      >
        {headerContent}
      </GradientHeader>
      {/* The overlap is on this View: with a RefreshControl, web applies the ScrollView style twice. */}
      <View
        className="flex-1 overflow-hidden rounded-t-[28px] bg-surface"
        style={{ marginTop: -HEADER_OVERLAP }}
      >
        <ScrollView
          key={scrollKey}
          className="flex-1"
          contentContainerStyle={{ paddingBottom: (footer || large ? 0 : insets.bottom) + 32 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            ) : undefined
          }
        >
          <View className="w-full max-w-[560px] self-center px-4 pt-6">{children}</View>
        </ScrollView>
      </View>
      {footer ? (
        <View
          className="border-t border-ink/[0.08] bg-card"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="w-full max-w-[560px] self-center px-4 pt-3">{footer}</View>
        </View>
      ) : null}
    </View>
  );
}
