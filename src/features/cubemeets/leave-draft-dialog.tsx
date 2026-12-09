import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CubemeetCover } from "./cubemeet-cover";
import { PillButton } from "./review-step";

// Same values as the `error` token and the error box of screen 08 (#C62828 on #FDECEC is above
// 4.5 to 1).
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
const UNTITLED = "Untitled Cubemeet";

// "ready": the question. "saving": the Save draft button shows a spinner and nothing can be
// dismissed. "error": the save failed; the error box shows and the button says Try again.
export type LeavePhase = "ready" | "saving" | "error";

// Shell preview switch (no database yet): the state the dialog opens in. "ready" is the normal
// screen, "saving" opens it already in its spinner state, "error" makes every save fail. Keep it
// "ready". The frame with no name is the same dialog while the name box is empty.
export const LEAVE_SHELL_STATE = "ready" as LeavePhase;

// Shell only: how long the fake save runs before it finishes.
export const FAKE_SAVE_MS = 900;

type LeaveDraftDialogProps = {
  visible: boolean;
  // The name typed so far; an empty string means no name yet.
  name: string;
  phase: LeavePhase;
  onSave: () => void;
  onKeepEditing: () => void;
  onLeave: () => void;
};

// Screen 09, Leave without saving (picture made with another AI, adjusted by Claude, session 53).
// Shown when the person leaves the Create flow with something filled in that is not saved. A
// centered popup like screen 08 (not the picture's bottom card), white card, 16 px corners,
// CARD_SHADOW, no big top tile (owner choice), the draft tile beside its name. Three actions:
// Save draft (gradient pill), Keep editing (tonal pill) and a quiet red "Leave without saving".
// The Android Back button and a tap on the dimmed area keep editing, except while saving.
export function LeaveDraftDialog({
  visible,
  name,
  phase,
  onSave,
  onKeepEditing,
  onLeave,
}: LeaveDraftDialogProps) {
  const named = name.trim() !== "";
  const saving = phase === "saving";
  const failed = phase === "error";

  function keepEditingIfIdle() {
    if (!saving) onKeepEditing();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={keepEditingIfIdle}
    >
      <View className="flex-1 items-center justify-center bg-ink/50 px-6">
        {/* The dimmed area is a button only for touch; screen readers use Keep editing. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={keepEditingIfIdle}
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
            Leave without saving?
          </Text>

          {failed ? (
            <View
              accessibilityRole="alert"
              style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
              className="mt-4 flex-row items-center gap-3 px-3 py-3"
            >
              <Ionicons name="alert-circle" size={22} color={ERROR} />
              <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                Couldn&apos;t save the draft. Try again.
              </Text>
            </View>
          ) : null}

          <View className="mt-4 flex-row items-center gap-3">
            <CubemeetCover status="draft" size={56} />
            <Text
              numberOfLines={2}
              className={
                named
                  ? "flex-1 font-heading text-lg leading-6 text-ink"
                  : "flex-1 font-heading text-lg leading-6 text-gray-600"
              }
            >
              {named ? name : UNTITLED}
            </Text>
          </View>

          {failed ? null : (
            <Text className="mt-4 text-center font-body text-[15px] leading-[22px] text-gray-600">
              Your Cubemeet is not saved yet. Save it as a draft to finish it later.
            </Text>
          )}

          <View className="mt-5 gap-2">
            <PillButton
              label={saving ? "Saving\u2026" : failed ? "Try again" : "Save draft"}
              icon={failed ? "refresh-outline" : "bookmark-outline"}
              variant="primary"
              loading={saving}
              onPress={onSave}
            />
            <PillButton
              label="Keep editing"
              variant="tonal"
              disabled={saving}
              onPress={onKeepEditing}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Leave without saving"
              accessibilityState={{ disabled: saving }}
              disabled={saving}
              onPress={onLeave}
              className={
                saving
                  ? "min-h-11 items-center justify-center opacity-60"
                  : "min-h-11 items-center justify-center active:opacity-70"
              }
            >
              <Text className="font-body-medium text-base text-error">Leave without saving</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
