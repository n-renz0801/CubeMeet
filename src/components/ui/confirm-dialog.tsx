import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/theme/colors";

import { Button } from "./button";
import { CARD_SHADOW } from "./card-shadow";
import { FormError } from "./form-error";

// Where a confirmed action stands. "ready": the question. "working": the confirm button shows a
// spinner and nothing can be dismissed. "error": it failed; the reason shows and the button says
// Try again.
export type ConfirmPhase = "ready" | "working" | "error";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  // danger: red (removes something). primary: blue.
  tone?: "danger" | "primary";
  // An icon tile above the title, for actions that need an extra beat of attention.
  icon?: ComponentProps<typeof Ionicons>["name"];
  phase?: ConfirmPhase;
  // Shown in the error phase.
  errorText?: string;
  // Must be typed before the action can be confirmed (deleting something with results in it).
  confirmText?: string;
  // Extra content between the message and the buttons.
  children?: ReactNode;
  // A third, quiet red choice under the others ("Leave without saving").
  extra?: { label: string; onPress: () => void };
};

// Phone keyboards may type curly apostrophes.
function plainQuotes(text: string): string {
  return text.trim().replace(/[\u2018\u2019]/g, "\u0027");
}

// The one confirmation popup of the app: a white 16 px card on a dimmed screen, the question, one
// short line, then the action above Cancel. The Android Back button and a tap on the dimmed area
// cancel, except while the action is running.
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  onCancel,
  onConfirm,
  tone = "danger",
  icon,
  phase = "ready",
  errorText = "Something went wrong. Try again.",
  confirmText,
  children,
  extra,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");
  // Start empty every time the dialog opens.
  if (!visible && typed !== "") setTyped("");

  const working = phase === "working";
  const failed = phase === "error";
  const danger = tone === "danger";
  const matches = confirmText === undefined || plainQuotes(typed) === plainQuotes(confirmText);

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
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View className="flex-1 items-center justify-center bg-ink/50 px-6 py-10">
          {/* The dimmed area is a button only for touch; screen readers use the Cancel button. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={cancelIfIdle}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityViewIsModal
            style={[CARD_SHADOW, { flexShrink: 1 }]}
            className="w-full max-w-[400px] overflow-hidden rounded-2xl bg-card"
          >
            <ScrollView
              style={{ flexGrow: 0 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20 }}
            >
              {icon ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  className={
                    "mb-4 h-14 w-14 items-center justify-center self-center rounded-xl " +
                    (danger ? "bg-error/10" : "bg-primary/10")
                  }
                >
                  <Ionicons name={icon} size={28} color={danger ? colors.error : colors.primary} />
                </View>
              ) : null}
              <Text
                accessibilityRole="header"
                className="text-center font-heading-extrabold text-[22px] leading-7 text-ink"
              >
                {title}
              </Text>
              {message ? (
                <Text className="mt-2 text-center font-body text-[15px] leading-[22px] text-gray-600">
                  {message}
                </Text>
              ) : null}
              {failed ? (
                <View className="mt-4">
                  <FormError message={errorText} />
                </View>
              ) : null}
              {children ? <View className="mt-4">{children}</View> : null}
              {confirmText !== undefined ? (
                <View className="mt-4 gap-2">
                  <Text className="font-body-medium text-[15px] leading-5 text-ink">
                    {"Type \u201c" + confirmText + "\u201d to confirm"}
                  </Text>
                  <TextInput
                    accessibilityLabel="Type the name to confirm"
                    value={typed}
                    onChangeText={setTyped}
                    editable={!working}
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="min-h-[48px] rounded-[10px] border border-gray-500 px-3 font-body text-base text-ink"
                  />
                </View>
              ) : null}
              <View className="mt-5 gap-2">
                <Button
                  label={failed ? "Try again" : confirmLabel}
                  variant={danger ? "danger" : "primary"}
                  large
                  loading={working}
                  disabled={!matches}
                  onPress={onConfirm}
                />
                <Button
                  label={cancelLabel}
                  variant="tonal"
                  large
                  disabled={working}
                  onPress={onCancel}
                />
                {extra ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={extra.label}
                    accessibilityState={{ disabled: working }}
                    onPress={working ? undefined : extra.onPress}
                    className={
                      "min-h-[44px] items-center justify-center active:opacity-70" +
                      (working ? " opacity-60" : "")
                    }
                  >
                    <Text className="font-body-medium text-base text-error">{extra.label}</Text>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
