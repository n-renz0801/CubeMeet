import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";

import { colors } from "@/theme/colors";

function RoundButton({
  label,
  icon,
  primary,
  loading,
  disabled,
  onPress,
}: {
  label: string;
  icon: "checkmark" | "close";
  primary: boolean;
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const tint = primary ? colors.onPrimary : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={loading || disabled ? undefined : onPress}
      className={
        "h-11 w-11 items-center justify-center rounded-full " +
        (primary ? "bg-primary active:opacity-90" : "bg-ink/[0.06] active:bg-ink/15") +
        (disabled ? " opacity-60" : "")
      }
    >
      {loading ? (
        <ActivityIndicator color={tint} />
      ) : (
        <Ionicons name={icon} size={24} color={tint} />
      )}
    </Pressable>
  );
}

// Yes and no beside a person who asked for something: a blue check and a gray cross. They have no
// visible text, so both say what they do to a screen reader.
export function AnswerButtons({
  acceptLabel,
  declineLabel,
  busy,
  locked,
  onAccept,
  onDecline,
}: {
  acceptLabel: string;
  declineLabel: string;
  // The answer that is being sent for this person.
  busy: "accept" | "decline" | null;
  // Something else is running: both are dimmed.
  locked: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <View className="flex-row gap-2">
      <RoundButton
        label={acceptLabel}
        icon="checkmark"
        primary
        loading={busy === "accept"}
        disabled={locked && busy !== "accept"}
        onPress={onAccept}
      />
      <RoundButton
        label={declineLabel}
        icon="close"
        primary={false}
        loading={busy === "decline"}
        disabled={locked && busy !== "decline"}
        onPress={onDecline}
      />
    </View>
  );
}
