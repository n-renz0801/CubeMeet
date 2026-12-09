import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CubemeetCover } from "./cubemeet-cover";

// Same values as the `error` token (the spinner needs a plain color string) and the error box
// of the Review screen (#C62828 on #FDECEC is above 4.5 to 1).
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
const UNTITLED = "Untitled Cubemeet";

// "ready": the question. "deleting": the red button shows a spinner and nothing can be dismissed.
// "error": the delete failed; the line is replaced by the error box and the button says Try again.
export type DeletePhase = "ready" | "deleting" | "error";

type DeleteDraftDialogProps = {
  visible: boolean;
  // The draft's name; an empty string means it has no name yet.
  name: string;
  // Ready-made text such as "2m ago".
  savedLabel: string;
  phase: DeletePhase;
  onCancel: () => void;
  onConfirm: () => void;
};

// The red button is local (not the shared Button) because it must show a spinner AND the label
// "Deleting..." together; the shared Button hides the label while loading. Same look as the
// shared danger variant: light red fill, red text.
function DeleteButton({ phase, onPress }: { phase: DeletePhase; onPress: () => void }) {
  const deleting = phase === "deleting";
  const label = deleting ? "Deleting..." : phase === "error" ? "Try again" : "Delete draft";
  const icon = phase === "error" ? "refresh-outline" : "trash-outline";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: deleting, disabled: deleting }}
      onPress={deleting ? undefined : onPress}
      className={
        deleting
          ? "min-h-[48px] items-center justify-center rounded-lg bg-error/10 px-4 opacity-60"
          : "min-h-[48px] items-center justify-center rounded-lg bg-error/10 px-4 active:bg-error/20"
      }
    >
      <View className="flex-row items-center justify-center gap-2">
        {deleting ? (
          <ActivityIndicator color={ERROR} />
        ) : (
          <Ionicons name={icon} size={20} color={ERROR} />
        )}
        <Text className="font-body-medium text-base text-error">{label}</Text>
      </View>
    </Pressable>
  );
}

// Screen 08, Delete draft (picture made with another AI, adjusted by Claude, 9 Dec 2026,
// session 52). A centered popup on a dimmed screen (owner choice over the picture's bottom
// sheet): white card, 16 px corners, CARD_SHADOW. ONE confirmation, no undo. The person sees
// WHICH draft goes: its cover tile, name (2 lines at most) and "Last saved". The red action is a
// light red fill with red text (owner choice over the picture's solid red); Cancel is the
// tonal blue Button and sits under it. The Android Back button and a tap on the dimmed area
// cancel, except while the delete is running.
export function DeleteDraftDialog({
  visible,
  name,
  savedLabel,
  phase,
  onCancel,
  onConfirm,
}: DeleteDraftDialogProps) {
  const named = name.trim() !== "";
  const busy = phase === "deleting";

  function cancelIfIdle() {
    if (!busy) onCancel();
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
        <View
          accessibilityViewIsModal
          style={CARD_SHADOW}
          className="w-full max-w-[400px] rounded-2xl bg-card p-5"
        >
          <View className="items-center">
            <CubemeetCover status="draft" size={56} />
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              Delete this draft?
            </Text>
            <Text
              numberOfLines={2}
              className={
                named
                  ? "mt-2 text-center font-heading text-lg leading-6 text-ink"
                  : "mt-2 text-center font-heading text-lg leading-6 text-gray-600"
              }
            >
              {named ? name : UNTITLED}
            </Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Ionicons name="time-outline" size={16} color="#4B5563" />
              <Text className="font-body text-[15px] text-gray-600">
                {"Last saved " + savedLabel}
              </Text>
            </View>
          </View>

          {phase === "error" ? (
            <View
              accessibilityRole="alert"
              style={{ backgroundColor: ERROR_BOX }}
              className="mt-5 flex-row items-center gap-3 rounded-[10px] px-3 py-3"
            >
              <Ionicons name="alert-circle" size={22} color={ERROR} />
              <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                Couldn&apos;t delete the draft. Try again.
              </Text>
            </View>
          ) : (
            <Text className="mt-5 text-center font-body text-[15px] leading-[22px] text-gray-600">
              This draft will be deleted for good. You can&apos;t undo this.
            </Text>
          )}

          <View className="mt-5 gap-2">
            <DeleteButton phase={phase} onPress={onConfirm} />
            <Button label="Cancel" variant="tonal" large onPress={onCancel} disabled={busy} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
