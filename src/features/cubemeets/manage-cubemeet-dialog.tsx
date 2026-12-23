import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";

// Same values as the `error` token (icons and the spinner need plain strings) and the error box
// of the Review screen (#C62828 on #FDECEC is above 4.5 to 1).
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
const PRIMARY = "#2457F5";

type IconName = ComponentProps<typeof Ionicons>["name"];

export type ManageKind = "start" | "conclude" | "delete";

// "ready": the question. "working": the confirm button shows a spinner and nothing can be
// dismissed. "error": the action failed; the error box shows and the button says Try again.
export type ManagePhase = "ready" | "working" | "error";

type ManageCubemeetDialogProps = {
  visible: boolean;
  kind: ManageKind;
  phase: ManagePhase;
  onCancel: () => void;
  onConfirm: () => void;
  // Set only for a Concluded Cubemeet: the name that must be typed before it can be deleted.
  concludedName: string | null;
};

const CONCLUDED_DELETE_BODY =
  "This can\u2019t be undone. Everyone\u2019s results from this Cubemeet are permanently removed, including from their records and statistics.";

// Phone keyboards may type curly apostrophes.
function plainQuotes(text: string): string {
  return text.trim().replace(/[\u2018\u2019]/g, "\u0027");
}

const COPY: Record<
  ManageKind,
  { title: string; body: string; confirm: string; failed: string; icon: IconName }
> = {
  start: {
    title: "Start Cubemeet?",
    body: "This changes the Cubemeet from Upcoming to Ongoing.",
    confirm: "Start",
    failed: "Couldn\u2019t start this Cubemeet. Try again.",
    icon: "play",
  },
  conclude: {
    title: "Conclude Cubemeet?",
    body: "The Cubemeet becomes read-only and can\u2019t be reopened.",
    confirm: "Conclude",
    failed: "Couldn\u2019t conclude this Cubemeet. Try again.",
    icon: "checkmark",
  },
  delete: {
    title: "Delete Cubemeet?",
    body: "This can\u2019t be undone. It removes the events, rounds, registrations and solves, makes the link and QR code stop working, and notifies the participants.",
    confirm: "Delete",
    failed: "Couldn\u2019t delete this Cubemeet. Try again.",
    icon: "trash-outline",
  },
};

// The pale red pill of the destructive action: light red fill, red text, a spinner next to the
// label while working. Same look as the shared danger variant, but fully rounded like PillButton.
export function DestructivePill({
  label,
  icon,
  working,
  disabled = false,
  onPress,
}: {
  label: string;
  icon?: IconName;
  working: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: working, disabled: working || disabled }}
      onPress={working || disabled ? undefined : onPress}
      className={
        working || disabled
          ? "min-h-[52px] items-center justify-center rounded-full bg-error/10 px-4 opacity-60"
          : "min-h-[52px] items-center justify-center rounded-full bg-error/10 px-4 active:bg-error/20"
      }
    >
      <View className="flex-row items-center justify-center gap-2">
        {working ? (
          <ActivityIndicator color={ERROR} />
        ) : icon ? (
          <Ionicons name={icon} size={20} color={ERROR} />
        ) : null}
        <Text className="font-body-medium text-base text-error">{label}</Text>
      </View>
    </Pressable>
  );
}

// Screen 13, Start, Conclude and Delete (picture made with another AI, adjusted by Claude, session
// 60). A centered popup on a dimmed screen like screens 08 and 09: white card, 16 px corners,
// CARD_SHADOW. An icon tile on top (blue for Start and Conclude, red for Delete), the title, one
// short line, then the confirm pill above a tonal Cancel pill. The confirm pill is the gradient
// pill for Start and Conclude and a pale red pill for Delete (owner rule over the picture's solid
// red). Wording and corners follow the written decisions, not the picture. The Android Back button
// and a tap on the dimmed area cancel, except while the action is running.
export function ManageCubemeetDialog({
  visible,
  kind,
  phase,
  onCancel,
  onConfirm,
  concludedName,
}: ManageCubemeetDialogProps) {
  const copy = COPY[kind];
  const working = phase === "working";
  const failed = phase === "error";
  const destructive = kind === "delete";

  const [typed, setTyped] = useState("");
  // Start empty every time the dialog opens.
  if (!visible && typed !== "") setTyped("");
  const needsName = destructive && concludedName !== null;
  const nameMatches = !needsName || plainQuotes(typed) === plainQuotes(concludedName ?? "");

  function cancelIfIdle() {
    if (!working) onCancel();
  }

  const confirmLabel = failed ? "Try again" : copy.confirm;
  const confirmIcon: IconName | undefined = failed ? "refresh-outline" : undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={cancelIfIdle}
    >
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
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
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className={
                  destructive
                    ? "h-14 w-14 items-center justify-center rounded-xl bg-error/10"
                    : "h-14 w-14 items-center justify-center rounded-xl bg-primary/10"
                }
              >
                <Ionicons name={copy.icon} size={28} color={destructive ? ERROR : PRIMARY} />
              </View>
              <Text
                accessibilityRole="header"
                className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
              >
                {copy.title}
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
                  {copy.failed}
                </Text>
              </View>
            ) : (
              <Text className="mt-3 text-center font-body text-[15px] leading-[22px] text-gray-600">
                {needsName ? CONCLUDED_DELETE_BODY : copy.body}
              </Text>
            )}

            {needsName ? (
              <View className="mt-4 gap-2">
                <Text className="font-body-medium text-[15px] leading-5 text-ink">
                  {"Type \u201c" + concludedName + "\u201d to confirm"}
                </Text>
                <TextInput
                  accessibilityLabel="Cubemeet name"
                  value={typed}
                  onChangeText={setTyped}
                  editable={!working}
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="min-h-[48px] rounded-[10px] border border-gray-400 px-3 font-body text-base text-ink"
                />
              </View>
            ) : null}

            <View className="mt-5 gap-2">
              {destructive ? (
                <DestructivePill
                  label={confirmLabel}
                  icon={confirmIcon}
                  working={working}
                  disabled={!nameMatches}
                  onPress={onConfirm}
                />
              ) : (
                <PillButton
                  label={confirmLabel}
                  icon={confirmIcon}
                  variant="primary"
                  loading={working}
                  onPress={onConfirm}
                />
              )}
              <PillButton label="Cancel" variant="tonal" disabled={working} onPress={onCancel} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
