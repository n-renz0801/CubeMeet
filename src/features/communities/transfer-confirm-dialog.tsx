import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { HEADER_END, HEADER_START } from "@/components/ui/gradient-header";
import type { Person } from "@/features/friends/friends-list-api";

import { RadioCard } from "./radio-card";

type TransferConfirmDialogProps = {
  // The person who was chosen. The caller shows the dialog only while someone is chosen, and keys
  // it by the person, so the radio choice starts fresh each time.
  person: Person;
  // While the request is sent: the Send request button shows a spinner and nothing can be
  // dismissed or changed.
  loading: boolean;
  onCancel: () => void;
  // `leaveAfter` is true when the owner picked "Leave the community".
  onConfirm: (leaveAfter: boolean) => void;
};

function firstNameOf(displayName: string): string {
  const first = displayName.trim().split(/\s+/)[0];
  return first || displayName;
}

// The popup of picture p3e-05 (slice 3e): a gradient top with the person's picture and "Make
// <first name> the owner?", two radio cards ("Stay as a member", preselected, and "Leave the
// community"), one muted line, and Cancel (tonal) and Send request (primary) side by side. The
// Android Back button and a tap on the dimmed area cancel, except while the request is being sent.
export function TransferConfirmDialog({
  person,
  loading,
  onCancel,
  onConfirm,
}: TransferConfirmDialogProps) {
  const [leave, setLeave] = useState(false);
  const first = firstNameOf(person.displayName);

  function cancelIfIdle() {
    if (!loading) onCancel();
  }

  return (
    <Modal
      visible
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
        <View
          accessibilityViewIsModal
          className="w-full max-w-[400px] overflow-hidden rounded-[20px] bg-card"
        >
          <LinearGradient
            colors={[HEADER_START, HEADER_END]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{ alignItems: "center", paddingHorizontal: 20, paddingVertical: 20 }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="rounded-[20px] bg-card p-1"
            >
              <Avatar name={person.displayName} path={person.avatarPath} size={56} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-3 text-center font-heading-extrabold text-[22px] leading-7 text-on-primary"
            >
              {`Make ${first} the owner?`}
            </Text>
          </LinearGradient>

          <View className="p-5">
            <View accessibilityRole="radiogroup" className="gap-2">
              <RadioCard
                title="Stay as a member"
                description="You remain in the community."
                selected={!leave}
                disabled={loading}
                onPress={() => setLeave(false)}
              />
              <RadioCard
                title="Leave the community"
                description={`You\u2019re removed once ${first} accepts.`}
                selected={leave}
                disabled={loading}
                onPress={() => setLeave(true)}
              />
            </View>
            <Text className="mt-3 font-body text-[15px] leading-[22px] text-gray-600">
              {`You stay the owner until ${first} accepts.`}
            </Text>
            <View className="mt-4 flex-row gap-2">
              <View className="flex-1">
                <Button
                  label="Cancel"
                  variant="tonal"
                  onPress={onCancel}
                  disabled={loading}
                  large
                />
              </View>
              <View className="flex-1">
                <Button
                  label="Send request"
                  onPress={() => onConfirm(leave)}
                  loading={loading}
                  large
                />
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
