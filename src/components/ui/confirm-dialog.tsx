import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "./button";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  // The label of the red action, for example "Leave".
  confirmLabel: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  // While the action runs: the red button shows a spinner and nothing can be dismissed.
  loading?: boolean;
};

// A centered popup on a dimmed screen (approved 8 Dec 2026): a white card with 20 px corners,
// a 22 px title, one muted line, and two buttons side by side. Cancel (tonal blue) is on the
// left, the red action on the right. The Android Back button and a tap on the dimmed area both
// cancel, except while the action is running.
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  onCancel,
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  function cancelIfIdle() {
    if (!loading) onCancel();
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
        {/* The dimmed area is a button only for touch; screen readers use the Cancel button. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={cancelIfIdle}
          style={StyleSheet.absoluteFill}
        />
        <View accessibilityViewIsModal className="w-full max-w-[400px] rounded-[20px] bg-card p-5">
          <Text
            accessibilityRole="header"
            className="font-heading-extrabold text-[22px] leading-7 text-ink"
          >
            {title}
          </Text>
          <Text className="mt-2 font-body text-[15px] leading-[22px] text-gray-600">{message}</Text>
          <View className="mt-6 flex-row gap-2">
            <View className="flex-1">
              <Button label={cancelLabel} variant="tonal" onPress={onCancel} disabled={loading} />
            </View>
            <View className="flex-1">
              <Button label={confirmLabel} variant="danger" onPress={onConfirm} loading={loading} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
