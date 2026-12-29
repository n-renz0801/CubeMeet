import { useEffect, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { IconName } from "@/components/ui/icon";
import { RoundButton } from "@/components/ui/round-button";
import { Toolbar } from "@/components/ui/toolbar";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

const SLIDE_MS = 320;

// Slides its content up from the bottom edge. It only moves the drawing (a transform): a layout
// animation would keep the position of the first layout, which Android still changes in a new window.
function SlideUp({ style, children }: { style: ViewStyle; children: ReactNode }) {
  const { height } = useWindowDimensions();
  const still = useReducedMotion();
  const offset = useSharedValue(still ? 0 : height);

  useEffect(() => {
    offset.set(withTiming(0, { duration: SLIDE_MS, easing: curves.enter }));
  }, [offset]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <Animated.View accessibilityViewIsModal style={[style, slide]}>
      {children}
    </Animated.View>
  );
}

// The one bottom sheet of the app. The page behind it dims while the sheet slides up (it just appears
// when the phone asks for less motion). It has 34 px top corners, a cross, a title in the middle, a
// scrolling body, and either a check that saves (`save`) or one named button that stays in view at the
// bottom (`footer`), never both.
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={leave}
      onDismiss={onDismiss}
    >
      <View style={{ flex: 1, backgroundColor: colors.scrim }}>
        {/* The dimmed area is a button only for touch; screen readers use Close. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          onPress={leave}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior="padding"
          style={{ flex: 1, justifyContent: "flex-end", paddingTop: insets.top + 8 }}
        >
          <SlideUp
            style={{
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
              <>
                <Pressable
                  accessible={false}
                  importantForAccessibility="no"
                  style={StyleSheet.absoluteFill}
                  onPress={menu.onClose}
                />
                <View className="absolute right-5 top-[70px]">{menu.content}</View>
              </>
            ) : null}
            {/* Android lifts the sheet a little higher than the keyboard: white, not dim, in between. */}
            <View
              pointerEvents="none"
              className="bg-card"
              style={{ position: "absolute", left: 0, right: 0, bottom: -80, height: 80 }}
            />
          </SlideUp>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
