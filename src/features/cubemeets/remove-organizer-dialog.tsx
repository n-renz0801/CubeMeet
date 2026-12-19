import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import { DestructivePill, type ManagePhase } from "./manage-cubemeet-dialog";

// Same values as the `error` token and the error box of the other dialogs.
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

const FAILED_TEXT = "Couldn\u2019t remove this organizer. Try again.";
const BODY_TEXT = "They will no longer be an organizer for this Cubemeet.";

// Screen 15, Remove this organizer (picture made with another AI, adjusted by Claude, session 61).
// The same centered popup as the other dialogs: white card, 16 px corners, CARD_SHADOW, red icon
// tile, title, the person's name, one short line, a pale red Remove pill above a tonal Cancel
// pill. Phases as in ManageCubemeetDialog: ready, working (nothing dismisses) and error (Try
// again). The body line and the failed text are my choice, unconfirmed.
export function RemoveOrganizerDialog({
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
              className="h-14 w-14 items-center justify-center rounded-xl bg-error/10"
            >
              <Ionicons name="person-remove-outline" size={28} color={ERROR} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              Remove this organizer?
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
                {FAILED_TEXT}
              </Text>
            </View>
          ) : (
            <>
              <Text
                numberOfLines={3}
                className="mt-3 text-center font-body-medium text-base text-ink"
              >
                {name}
              </Text>
              <Text className="mt-1 text-center font-body text-[15px] leading-[22px] text-gray-600">
                {BODY_TEXT}
              </Text>
            </>
          )}

          <View className="mt-5 gap-2">
            <DestructivePill
              label={failed ? "Try again" : "Remove"}
              icon={failed ? "refresh-outline" : undefined}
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
