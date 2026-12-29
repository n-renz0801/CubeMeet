import { useEffect, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

// Where a confirmed action stands. "ready": the question. "working": the confirm button shows a
// spinner and nothing can be dismissed. "error": it failed; the reason shows and the button says
// Try again.
export type ConfirmPhase = "ready" | "working" | "error";

type ConfirmDialogProps = {
  visible: boolean;
  // A short question that names the thing ("Remove Bea Lim?").
  title: string;
  // One line: what is lost or what happens next.
  message?: string;
  // One word where it can be: the same verb as the title.
  confirmLabel: string;
  cancelLabel?: string;
  onCancel: () => void;
  // Set when the left button is an answer too ("Keep old"): Back and the dimmed area then only close.
  onDismiss?: () => void;
  onConfirm: () => void;
  // danger: red (removes something). primary: blue.
  tone?: "danger" | "primary";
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

const MARGIN = 12;
const WIDEST = 440;

// Phone keyboards may type curly apostrophes.
export function plainQuotes(text: string): string {
  return text.trim().replace(/[\u2018\u2019]/g, "\u0027");
}

// Comes up a little while the dimmed screen fades in.
function Rise({ children }: { children: ReactNode }) {
  const away = useSharedValue(1);
  useEffect(() => {
    away.set(
      withTiming(0, { duration: 280, easing: curves.enter, reduceMotion: ReduceMotion.System }),
    );
  }, [away]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: away.get() * 40 }] }));
  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        {
          width: "100%",
          maxWidth: WIDEST,
          alignSelf: "center",
          flexShrink: 1,
          overflow: "hidden",
          borderRadius: 36,
          borderCurve: "continuous",
          backgroundColor: colors.card,
        },
        place,
      ]}
    >
      {children}
    </Animated.View>
  );
}

// The one question of the app: a white card near the thumb, over a dimmed screen. Cancel is left, the
// action right; labels too long for that stand under each other, the action first. The Android Back
// button and a tap on the dimmed area cancel, except while the action is running.
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  onCancel,
  onDismiss = onCancel,
  onConfirm,
  tone = "danger",
  phase = "ready",
  errorText = "Something went wrong. Try again.",
  confirmText,
  children,
  extra,
}: ConfirmDialogProps) {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const [typed, setTyped] = useState("");
  // Start empty every time the dialog opens.
  if (!visible && typed !== "") setTyped("");

  const working = phase === "working";
  const failed = phase === "error";
  const matches = confirmText === undefined || plainQuotes(typed) === plainQuotes(confirmText);

  const action = failed ? "Try again" : confirmLabel;
  // A letter of the button text is about 9.2 wide.
  const longest = Math.max(action.length, cancelLabel.length) * 9.2 * Math.min(fontScale, 1.4);
  const half = (Math.min(width - 2 * MARGIN, WIDEST) - 44 - 8) / 2;
  const stacked = longest > half - 32;

  function dismissIfIdle() {
    if (!working) onDismiss();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismissIfIdle}
    >
      <View style={{ flex: 1, backgroundColor: colors.scrim }}>
        {/* The dimmed area is a button only for touch; screen readers use the Cancel button. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={dismissIfIdle}
          style={StyleSheet.absoluteFill}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior="padding"
          style={{
            flex: 1,
            justifyContent: "flex-end",
            paddingHorizontal: MARGIN,
            paddingTop: insets.top + MARGIN,
          }}
        >
          <Rise>
            <ScrollView
              style={{ flexGrow: 0 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 26, paddingBottom: 18 }}
            >
              <Text accessibilityRole="header" className="type-heading-dialog text-ink">
                {title}
              </Text>
              {message ? (
                <Text className="type-body-regular mt-2 text-muted">{message}</Text>
              ) : null}
              {failed ? (
                <View className="mt-4">
                  <Note kind="problem" text={errorText} />
                </View>
              ) : null}
              {children ? <View className="mt-4">{children}</View> : null}
              {confirmText !== undefined ? (
                <View className="mt-4">
                  <TextField
                    label={"Type \u201c" + confirmText + "\u201d to confirm"}
                    value={typed}
                    onChangeText={setTyped}
                    editable={!working}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              ) : null}
              <View className={"mt-6 gap-2 " + (stacked ? "" : "flex-row-reverse")}>
                <Button
                  label={action}
                  variant={tone === "danger" ? "danger-main" : "primary"}
                  large
                  grow={!stacked}
                  loading={working}
                  disabled={!matches}
                  onPress={onConfirm}
                />
                <Button
                  label={cancelLabel}
                  variant="secondary"
                  large
                  grow={!stacked}
                  disabled={working}
                  onPress={onCancel}
                />
              </View>
              {extra ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={extra.label}
                  accessibilityState={{ disabled: working }}
                  onPress={working ? undefined : extra.onPress}
                  className="mt-2 min-h-[44px] items-center justify-center rounded-full active:bg-error-fill"
                >
                  <Text className={"type-button-small " + (working ? "text-off" : "text-error")}>
                    {extra.label}
                  </Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </Rise>
          {/* Clear of the Android buttons; on an iPhone it stands beside the round corners. */}
          <View
            style={{ height: Platform.OS === "android" ? Math.max(insets.bottom, MARGIN) : MARGIN }}
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
