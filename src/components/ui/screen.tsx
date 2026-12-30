import { router, useScrollToTop, type Href } from "expo-router";
import { useRef, type ReactElement, type ReactNode } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";

import { AppHeader } from "./app-header";
import { OutOfDateNote } from "./out-of-date-note";
import { TAB_ROOM } from "./tab-pill";

// Back to where the person came from, or to `fallback` when the screen was opened directly.
export function goBackOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

// A long list under the content: only the rows near the screen are drawn. Rows run from edge to edge
// and bring their own padding and top line.
export type ScreenList<T> = {
  items: readonly T[];
  keyOf: (item: T) => string;
  row: (item: T, index: number) => ReactElement;
  // Under the last row (Load more).
  end?: ReactNode;
};

type ScreenProps<T> = {
  title?: string;
  // The big title of a tab. Leaves room for the floating pill.
  large?: boolean;
  // Draws the back arrow. Tabs leave it out.
  onBack?: () => void;
  // The bell, only on the tabs.
  showBell?: boolean;
  showSettings?: boolean;
  // Right end of the title row: the Manage or More button, or a "+".
  headerRight?: ReactNode;
  // Under the title row, stays in view.
  headerContent?: ReactNode;
  // Stays in view under the content: the main action of the screen.
  footer?: ReactNode;
  // Pull to refresh.
  refreshing?: boolean;
  onRefresh?: () => void;
  // The last refresh failed: one line under the header says so, the old content stays.
  outOfDate?: boolean;
  // The content starts at the top again when this changes (the step of a form).
  scrollKey?: string;
  list?: ScreenList<T>;
  children?: ReactNode;
};

// The frame of every screen: the header, one centered column that scrolls, and an optional footer
// with the main action. The content and the footer move up when the keyboard opens.
export function Screen<T>({
  title,
  large = false,
  onBack,
  showBell = false,
  showSettings = false,
  headerRight,
  headerContent,
  footer,
  refreshing = false,
  onRefresh,
  outOfDate = false,
  scrollKey,
  list,
  children,
}: ScreenProps<T>) {
  const insets = useSafeAreaInsets();
  // iOS can scroll to the focused field by itself, but only without a footer to lift.
  const scrollsToField = Platform.OS === "ios" && !footer;
  const scrolling = {
    keyboardShouldPersistTaps: "handled" as const,
    keyboardDismissMode: "on-drag" as const,
    automaticallyAdjustKeyboardInsets: scrollsToField,
    refreshControl: onRefresh ? (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={colors.primary}
        colors={[colors.primary]}
      />
    ) : undefined,
  };
  const bottomRoom = large ? insets.bottom + TAB_ROOM : (footer ? 0 : insets.bottom) + 32;
  const scroller = useRef<ScrollView>(null);
  useScrollToTop(scroller);

  return (
    <View className="flex-1 bg-card">
      <AppHeader
        title={title}
        large={large}
        onBack={onBack}
        showBell={showBell}
        showSettings={showSettings}
        right={headerRight}
      >
        {headerContent}
      </AppHeader>
      {outOfDate ? <OutOfDateNote /> : null}
      <KeyboardAvoidingView behavior="padding" enabled={!scrollsToField} style={{ flex: 1 }}>
        {list ? (
          <FlatList
            {...scrolling}
            className="flex-1"
            data={list.items}
            keyExtractor={list.keyOf}
            renderItem={({ item, index }) => list.row(item, index)}
            initialNumToRender={12}
            ListHeaderComponent={<View className="px-4 pb-2 pt-6">{children}</View>}
            ListFooterComponent={
              <View className={`px-4 ${list.items.length > 0 ? "border-t border-line" : ""}`}>
                {list.end ?? null}
              </View>
            }
            contentContainerStyle={{
              width: "100%",
              maxWidth: 560,
              alignSelf: "center",
              paddingBottom: bottomRoom,
            }}
          />
        ) : (
          <ScrollView
            ref={scroller}
            {...scrolling}
            key={scrollKey}
            className="flex-1"
            contentContainerStyle={{ paddingBottom: bottomRoom }}
          >
            <View className="w-full max-w-[560px] self-center px-4 pt-6">{children}</View>
          </ScrollView>
        )}
        {footer ? (
          <View
            className="border-t border-line bg-card"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
          >
            <View className="w-full max-w-[560px] self-center px-4 pt-3">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
