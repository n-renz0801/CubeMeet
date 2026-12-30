import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { IconName } from "@/components/ui/icon";
import { Overlay } from "@/components/ui/overlay";
import { RoundButton } from "@/components/ui/round-button";
import { Toolbar } from "@/components/ui/toolbar";
import { colors } from "@/theme/colors";

const menuGoes = FadeOut.duration(120);

// The one bottom sheet of the app. The page behind it dims while the sheet slides up, and the sheet
// slides down again when it closes (`Overlay`; put a sheet that is only there while it is open in a
// `Presence`). It has 34 px top corners, a cross, a title in the middle, a scrolling body, and either a
// check that saves (`save`) or one named button that stays in view at the bottom (`footer`), never both.
export function Sheet({
  visible,
  title,
  onClose,
  children,
  header,
  footer,
  save,
  action,
  menu,
  onDismiss,
  tall = false,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  // Stays in view under the title (a search field).
  header?: ReactNode;
  footer?: ReactNode;
  // The check at the right of the title.
  save?: { label?: string; onPress: () => void; disabled?: boolean; loading?: boolean };
  // Another button there instead (a plus).
  action?: { icon: IconName; label: string; onPress: () => void; open?: boolean };
  // Under that button while it is open (`Menu`). A touch elsewhere and Back only close the menu.
  menu?: { content: ReactNode; onClose: () => void } | null;
  // iOS only: the sheet has left the screen, so another modal can open.
  onDismiss?: () => void;
  // The content may use the whole height of the screen (the keypad of the time entry).
  tall?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const leave = menu ? menu.onClose : onClose;
  return (
    <Overlay
      kind="sheet"
      visible={visible}
      onAway={leave}
      onDismiss={onDismiss}
      room={{ paddingTop: insets.top + 8 }}
      panel={{
        backgroundColor: colors.onPrimary,
        borderTopLeftRadius: 34,
        borderTopRightRadius: 34,
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom + 4, 20),
        width: "100%",
        maxWidth: 480,
        alignSelf: "center",
        maxHeight: height - insets.top - 8,
        flexShrink: 1,
      }}
    >
      <Toolbar
        inSheet
        title={title}
        onClose={onClose}
        right={
          save ? (
            <RoundButton
              icon="check"
              kind="main"
              label={save.label ?? "Save"}
              onPress={save.onPress}
              disabled={save.disabled}
              loading={save.loading}
            />
          ) : action ? (
            <RoundButton {...action} />
          ) : undefined
        }
      />
      {header ? <View className="px-5 pt-4">{header}</View> : null}
      <ScrollView
        style={{ maxHeight: tall ? undefined : height * 0.6, flexShrink: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 6, paddingTop: 20 }}
      >
        {children}
      </ScrollView>
      {footer ? <View className="px-5 pt-4">{footer}</View> : null}
      {menu ? (
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          onPress={menu.onClose}
        />
      ) : null}
      {menu ? (
        <Animated.View exiting={menuGoes} style={{ position: "absolute", right: 20, top: 70 }}>
          {menu.content}
        </Animated.View>
      ) : null}
      {/* Android lifts the sheet a little higher than the keyboard: white, not dim, in between. */}
      <View
        pointerEvents="none"
        className="bg-card"
        style={{ position: "absolute", left: 0, right: 0, bottom: -80, height: 80 }}
      />
    </Overlay>
  );
}
