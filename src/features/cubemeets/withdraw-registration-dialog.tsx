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

const BODY_TEXT =
  "Your registrations, round assignments and solves will be permanently deleted. You can register again while registration is open.";
const FAILED_TEXT = "Couldn\u2019t withdraw. Try again.";

// "Withdraw from this Cubemeet?" The same centered popup as the other dialogs. Phases: ready,
// working (spinner, both buttons disabled, nothing dismisses) and error (Try again). The icon tile
// and the red confirm are my choice (unconfirmed): withdrawing deletes the person's registration
// data, so it is a danger, even though they can register again.
export function WithdrawRegistrationDialog({
  visible,
  phase,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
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
              className="h-14 w-14 items-center justify-center rounded-xl bg-error/10"
            >
              <Ionicons name="exit-outline" size={28} color={ERROR} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              Withdraw from this Cubemeet?
            </Text>
          </View>

          {working ? (
            <View
              accessible
              accessibilityLabel="Withdrawing"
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
              {BODY_TEXT}
            </Text>
          )}

          <View className="mt-5 gap-2">
            <DestructivePill
              label={failed ? "Try again" : "Withdraw"}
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
