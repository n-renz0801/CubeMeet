import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import type { ManagePhase } from "./manage-cubemeet-dialog";

// Plain color strings (icons and styles need them): the `primary` and `error` tokens and the
// error box.
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

const COPY = {
  end: {
    verb: "End",
    body: "The rounds are locked and nobody can join or drop this event until you reopen it.",
    confirm: "End event",
    icon: "flag-outline",
  },
  reopen: {
    verb: "Reopen",
    body: "Rounds can be added and changed again, and people can join or drop this event.",
    confirm: "Reopen event",
    icon: "lock-open-outline",
  },
} as const;

export type EventStatusKind = keyof typeof COPY;

// "End <event>?" and "Reopen <event>?" (Phase 7 slice 7d). The same centered popup as Start and
// Conclude. Phases: ready, working (nothing dismisses) and error (the reason, Try again).
export function EventStatusDialog({
  visible,
  kind,
  name,
  phase,
  failedText,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  kind: EventStatusKind;
  name: string;
  phase: ManagePhase;
  failedText?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = COPY[kind];
  const working = phase === "working";
  const failed = phase === "error";

  function cancelIfIdle() {
    if (!working) onCancel();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={cancelIfIdle}
    >
      <View className="flex-1 items-center justify-center bg-ink/50 px-6">
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={cancelIfIdle}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={CARD_SHADOW}
          className="w-full max-w-[400px] rounded-2xl bg-card p-5"
        >
          <View className="items-center">
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="h-14 w-14 items-center justify-center rounded-xl bg-primary/10"
            >
              <Ionicons name={copy.icon} size={28} color={PRIMARY} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              {copy.verb + " " + name + "?"}
            </Text>
          </View>

          {failed ? (
            <View
              accessibilityRole="alert"
              style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
              className="mt-4 flex-row items-center gap-3 px-3 py-3"
            >
              <Ionicons name="alert-circle" size={22} color={ERROR} />
              <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                {failedText}
              </Text>
            </View>
          ) : (
            <Text className="mt-3 text-center font-body text-[15px] leading-[22px] text-gray-600">
              {copy.body}
            </Text>
          )}

          <View className="mt-5 gap-2">
            <PillButton
              label={failed ? "Try again" : copy.confirm}
              variant="primary"
              loading={working}
              onPress={onConfirm}
            />
            <PillButton label="Cancel" variant="tonal" disabled={working} onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
