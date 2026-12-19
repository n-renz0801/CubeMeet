import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import type { ManagePhase } from "./manage-cubemeet-dialog";

// Plain color strings (icons need them): the `primary` and `error` tokens and the error box.
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

const FAILED_TEXT = "Couldn\u2019t send the offer. Try again.";

// Screen 16, frame C: "Transfer ownership to {name}?" (picture made with another AI, adjusted
// by Claude, session 63). The same centered popup as the other dialogs: white card, 16 px
// corners, CARD_SHADOW, a blue icon tile (sending an offer is not a danger), title, one short
// body, a blue Send offer pill above a tonal Cancel pill. Phases: ready, working (a spinner
// instead of the body, both buttons disabled, nothing dismisses) and error (error box, the
// button says Try again). The body text and the failed text are my choice, unconfirmed.
export function TransferConfirmDialog({
  visible,
  name,
  phase,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  name: string;
  phase: ManagePhase;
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
              className="h-14 w-14 items-center justify-center rounded-xl bg-primary/10"
            >
              <Ionicons name="swap-horizontal" size={28} color={PRIMARY} />
            </View>
            <Text
              accessibilityRole="header"
              numberOfLines={4}
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              {"Transfer ownership to " + name + "?"}
            </Text>
          </View>

          {working ? (
            <View
              accessible
              accessibilityLabel="Sending the offer"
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
                {FAILED_TEXT}
              </Text>
            </View>
          ) : (
            <Text className="mt-3 text-center font-body text-[15px] leading-[22px] text-gray-600">
              {name +
                " will be asked to accept. Until they do, you stay the creator. After they accept, you become an organizer."}
            </Text>
          )}

          <View className="mt-5 gap-2">
            <PillButton
              label={failed ? "Try again" : "Send offer"}
              icon={failed ? "refresh" : undefined}
              variant="primary"
              disabled={working}
              onPress={onConfirm}
            />
            <PillButton label="Cancel" variant="tonal" disabled={working} onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
