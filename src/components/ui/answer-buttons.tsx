import { View } from "react-native";

import { RoundButton } from "@/components/ui/round-button";

// No and yes beside a person who asked for something: a pale cross and a blue check. They have no
// visible text, so both say what they do to a screen reader.
export function AnswerButtons({
  acceptLabel,
  declineLabel,
  busy,
  locked,
  on = "page",
  onAccept,
  onDecline,
}: {
  acceptLabel: string;
  declineLabel: string;
  // The answer that is being sent for this person.
  busy: "accept" | "decline" | null;
  // Something else is running: both are off.
  locked: boolean;
  // stage: a glass cross and a white check.
  on?: "page" | "stage";
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <View className="flex-row gap-2.5">
      <RoundButton
        size={44}
        kind={on === "stage" ? "glass" : "soft"}
        icon="close"
        label={declineLabel}
        loading={busy === "decline"}
        disabled={locked && busy !== "decline"}
        onPress={onDecline}
      />
      <RoundButton
        size={44}
        kind={on === "stage" ? "white" : "main"}
        icon="check"
        label={acceptLabel}
        loading={busy === "accept"}
        disabled={locked && busy !== "accept"}
        onPress={onAccept}
      />
    </View>
  );
}
