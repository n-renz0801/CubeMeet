import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { SwitchTrack } from "@/components/ui/switch";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { openPushSettings, turnPushOff, turnPushOn, usePush } from "./push";

const TITLE = "Phone notifications";
const FAILED = "Couldn\u2019t change notifications. Check your connection and try again.";

// The section "Notifications" in Settings: one switch for all kinds. When Android blocks them, the row
// opens Android's settings instead. The whole row is the control.
export function PhoneNotificationsRow({
  onProblem,
}: {
  onProblem: (message: string | null) => void;
}) {
  const { on, blocked } = usePush();
  // Moves at once; falls back when it did not work.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const shown = wanted ?? on;
  const detail = blocked
    ? "Turned off in Android\u2019s settings. Tap to open them."
    : "New Cubemeets, and when yours starts or your event ends";

  async function press() {
    if (wanted !== null) return;
    onProblem(null);
    if (blocked) {
      void openPushSettings();
      return;
    }
    feel.tick();
    setWanted(!on);
    const problem = await (on ? turnPushOff() : turnPushOn());
    setWanted(null);
    if (problem) onProblem(FAILED);
  }

  return (
    <View className="mb-2">
      <Text accessibilityRole="header" className="type-heading-group mb-2 text-ink">
        Notifications
      </Text>
      <Pressable
        accessibilityRole={blocked ? "button" : "switch"}
        accessibilityLabel={TITLE + ". " + detail}
        accessibilityState={blocked ? undefined : { checked: shown, busy: wanted !== null }}
        onPress={() => void press()}
        className="min-h-[88px] flex-row items-center gap-3.5 overflow-hidden rounded-card bg-tint py-3 pl-4 pr-3 active:bg-line"
      >
        <Icon name="bell" size={26} color={colors.primary} />
        <View className="flex-1 gap-0.5">
          <Text className="type-body-name text-ink">{TITLE}</Text>
          <Text className="type-body-small text-muted">{detail}</Text>
        </View>
        <SwitchTrack on={shown} />
      </Pressable>
    </View>
  );
}
