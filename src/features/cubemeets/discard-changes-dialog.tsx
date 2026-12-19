import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";

type DiscardChangesDialogProps = {
  visible: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
};

// Shown when the person leaves Edit Cubemeet (screen 12) with changes that are not saved. The
// same popup shape as the Leave dialog of screen 09, but there is no draft to save: a live
// Cubemeet keeps its saved version. Two actions: Keep editing (gradient pill) and a quiet red
// "Discard changes". The Android Back button and a tap on the dimmed area keep editing.
export function DiscardChangesDialog({
  visible,
  onKeepEditing,
  onDiscard,
}: DiscardChangesDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onKeepEditing}
    >
      <View className="flex-1 items-center justify-center bg-ink/50 px-6">
        {/* The dimmed area is a button only for touch; screen readers use Keep editing. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onKeepEditing}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={CARD_SHADOW}
          className="w-full max-w-[400px] rounded-2xl bg-card p-5"
        >
          <Text
            accessibilityRole="header"
            className="text-center font-heading-extrabold text-[22px] leading-7 text-ink"
          >
            Discard changes?
          </Text>
          <Text className="mt-3 text-center font-body text-[15px] leading-[22px] text-gray-600">
            Your changes are not saved yet. The Cubemeet stays as it was.
          </Text>

          <View className="mt-5 gap-2">
            <PillButton label="Keep editing" variant="primary" onPress={onKeepEditing} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Discard changes"
              onPress={onDiscard}
              className="min-h-11 items-center justify-center active:opacity-70"
            >
              <Text className="font-body-medium text-base text-error">Discard changes</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
