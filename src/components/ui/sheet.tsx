import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";

// The one bottom sheet of the app: 28 px top corners, a title and a close circle, a scrolling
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
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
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
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: colors.surface,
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
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between gap-3 px-4 pb-3">
              <Text
                accessibilityRole="header"
                numberOfLines={2}
                className="flex-1 font-heading-extrabold text-[22px] leading-7 text-ink"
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
              style={{ maxHeight: height * 0.6, flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 6, paddingTop: 2 }}
            >
              {children}
            </ScrollView>
            {footer ? <View className="px-4 pt-3">{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
