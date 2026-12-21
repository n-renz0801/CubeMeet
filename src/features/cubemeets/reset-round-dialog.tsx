import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import { DestructivePill, type ManagePhase } from "./manage-cubemeet-dialog";

// Plain color strings (icons and styles need them): the `primary` and `error` tokens and the
// error box.
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

const DEFAULT_FAILED_TEXT = "Couldn\u2019t reset this round. Try again.";

// "Reset all solves in this round?" (Phase 8 slice 8d). The same centered popup and phases as the
// Remove round dialog.
export function ResetRoundDialog({
  visible,
  solves,
  people,
  phase,
  failedText,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  solves: number;
  people: number;
  phase: ManagePhase;
  failedText?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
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
              className="h-14 w-14 items-center justify-center rounded-xl bg-error/10"
            >
              <Ionicons name="trash-outline" size={28} color={ERROR} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              Reset all solves in this round?
            </Text>
          </View>

          {working ? (
            <View
              accessible
              accessibilityLabel="Resetting"
              accessibilityState={{ busy: true }}
              className="mt-4 items-center"
            >
              <ActivityIndicator color={PRIMARY} />
            </View>
          ) : failed ? (
            <View
              accessibilityRole="alert"
              style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
              className="mt-4 flex-row items-center gap-3 px-3 py-3"
            >
              <Ionicons name="alert-circle" size={22} color={ERROR} />
              <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                {failedText ?? DEFAULT_FAILED_TEXT}
              </Text>
            </View>
          ) : (
            <Text className="mt-3 text-center font-body text-[15px] leading-[22px] text-gray-600">
              {"This permanently deletes " +
                (solves === 1 ? "1 solve" : solves + " solves") +
                " from " +
                (people === 1 ? "1 person" : people + " people") +
                ". " +
                (people === 1 ? "That person stays" : "They stay") +
                " in the round. This can\u2019t be undone."}
            </Text>
          )}

          <View className="mt-5 gap-2">
            <DestructivePill
              label={failed ? "Try again" : "Reset"}
              icon={failed ? "refresh" : undefined}
              working={working}
              onPress={onConfirm}
            />
            <PillButton label="Cancel" variant="tonal" disabled={working} onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
