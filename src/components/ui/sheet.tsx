import { Ionicons } from "@expo/vector-icons";
import { useEffect, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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

import { colors } from "@/theme/colors";

const SLIDE_MS = 220;

// Slides its content up from the bottom edge. It only moves the drawing (a transform): a layout
// animation would keep the position of the first layout, which Android still changes in a new window.
function SlideUp({ style, children }: { style: ViewStyle; children: ReactNode }) {
  const { height } = useWindowDimensions();
  const still = useReducedMotion();
  const offset = useSharedValue(still ? 0 : height);

  useEffect(() => {
    offset.set(withTiming(0, { duration: SLIDE_MS }));
  }, [offset]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <Animated.View accessibilityViewIsModal style={[style, slide]}>
      {children}
    </Animated.View>
  );
}

// The one bottom sheet of the app. The page behind it dims while the sheet slides up (it just appears
// when the phone asks for less motion). It has 28 px top corners, a title and a close circle, a scrolling
// body and an optional footer that stays in view (for the confirm button).
export function Sheet({
  visible,
  title,
  onClose,
  children,
  header,
  footer,
  onDismiss,
  titleRight,
  tall = false,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  // Stays in view under the title (a search field).
  header?: ReactNode;
  footer?: ReactNode;
  // iOS only: the sheet has left the screen, so another modal can open.
  onDismiss?: () => void;
  // Left of the close circle (a "..." button).
  titleRight?: ReactNode;
  // The content may use the whole height of the screen (the keypad of the time entry).
  tall?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <View style={{ flex: 1, backgroundColor: colors.scrim }}>
        {/* The dimmed area is a button only for touch; screen readers use Close. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior="padding"
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <SlideUp
            style={{
              backgroundColor: colors.onPrimary,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 480,
              alignSelf: "center",
              maxHeight: height - insets.top - 8,
              flexShrink: 1,
            }}
          >
            <View className="flex-row items-center justify-between gap-3 px-4 pb-3 pt-4">
              <Text
                accessibilityRole="header"
                numberOfLines={2}
                className="flex-1 font-heading-extrabold text-lg text-ink"
              >
                {title}
              </Text>
              {titleRight}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={colors.navy} />
              </Pressable>
            </View>
            {header ? <View className="px-4 pb-3">{header}</View> : null}
            <ScrollView
              style={{ maxHeight: tall ? undefined : height * 0.6, flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 6, paddingTop: 2 }}
            >
              {children}
            </ScrollView>
            {footer ? <View className="px-4 pt-3">{footer}</View> : null}
          </SlideUp>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
