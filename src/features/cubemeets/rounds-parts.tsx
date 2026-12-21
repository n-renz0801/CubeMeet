import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { statusName, type RoundStatus } from "./rounds-api";

// Small pieces shared by the Rounds screen and its two sheets (Phase 7 slice 7b).

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
// The unselected radio: gray on white (about 4.8 to 1).
const RADIO_OFF = "#6B7280";
const SHEET_RADIUS = 28;

type IconName = ComponentProps<typeof Ionicons>["name"];

// Status chips: dark text on a pale fill (all above 4.5 to 1), and each carries its word.
const STATUS_CHIP: Record<RoundStatus, { icon: IconName; fill: string; text: string }> = {
  upcoming: { icon: "time-outline", fill: "#EDE9FE", text: "#4C2FA8" },
  ongoing: { icon: "play-circle-outline", fill: "#DCFCE7", text: "#166534" },
  completed: { icon: "checkmark-circle-outline", fill: "#E5E7EB", text: "#374151" },
};

export function StatusChip({ status }: { status: RoundStatus }) {
  const chip = STATUS_CHIP[status];
  return (
    <View
      accessible
      accessibilityLabel={"Status: " + statusName(status)}
      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
      style={{ backgroundColor: chip.fill }}
    >
      <Ionicons name={chip.icon} size={14} color={chip.text} />
      <Text className="font-body-medium text-sm" style={{ color: chip.text }}>
        {statusName(status)}
      </Text>
    </View>
  );
}

// A modal bottom sheet (28 px top corners, like the Add events sheet): title and close circle,
// a scrolling body, and a footer for the confirm pill.
export function BottomSheet({
  visible,
  title,
  closeLabel,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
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
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
              maxHeight: height - insets.top - 8,
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-3">
              <Text
                accessibilityRole="header"
                className="flex-1 font-heading-extrabold text-[22px] text-ink"
              >
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </Pressable>
            </View>
            <ScrollView
              style={{ maxHeight: height * 0.55, flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
            >
              {children}
            </ScrollView>
            <View className="px-4 pt-4">{footer}</View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// A group of radio rows under a bold heading with a filled icon (the heading style of the
// Cubemeet page). One choice is selected; a tap changes it.
export function OptionGroup<T extends string>({
  icon,
  title,
  options,
  value,
  disabled = false,
  onChange,
}: {
  icon: IconName;
  title: string;
  options: { code: T; name: string }[];
  value: T;
  disabled?: boolean;
  onChange: (code: T) => void;
}) {
  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Ionicons name={icon} size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {options.map((option, index) => {
          const selected = option.code === value;
          return (
            <Pressable
              key={option.code}
              accessibilityRole="radio"
              accessibilityLabel={option.name}
              accessibilityState={{ selected, disabled }}
              onPress={disabled ? undefined : () => onChange(option.code)}
              className={
                "min-h-[52px] flex-row items-center gap-3 px-4 py-2 active:opacity-80" +
                (index === 0 ? "" : " border-t border-ink/[0.08]")
              }
            >
              <Ionicons
                name={selected ? "radio-button-on" : "radio-button-off"}
                size={24}
                color={selected ? PRIMARY : RADIO_OFF}
              />
              <Text className="flex-1 font-body-medium text-base text-ink">{option.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
