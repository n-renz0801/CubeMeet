import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormError } from "@/components/ui/form-error";
import { HEADER_END, HEADER_START } from "@/components/ui/gradient-header";

import type { CommunityTransfer } from "./community-detail-api";
import { respondToOwnershipTransfer } from "./community-transfers-api";

// Navy at 30 percent, the same fill as the chips on the community header.
const DECLINE_FILL = "rgba(11,31,102,0.30)";
const ON_PRIMARY = "#FFFFFF";

type TransferCardProps = {
  communityId: string;
  transfer: CommunityTransfer;
  // Called after Accept or Decline worked: the screen reloads. The card is keyed by the reload
  // count, so it is replaced (or removed) with the new state.
  onChanged: () => void;
};

// The card for the person who is offered ownership: a gradient card with a crown circle,
// "<name> wants to make you the owner", a white Accept and a navy-tint Decline. There is no second
// confirmation (approved design). It is shown instead of an invitation card.
export function TransferCard({ communityId, transfer, onChanged }: TransferCardProps) {
  // Which button is running. It stays set after a success until the reload replaces this card.
  const [running, setRunning] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function answer(accept: boolean) {
    setError(null);
    setRunning(accept ? "accept" : "decline");
    const result = await respondToOwnershipTransfer(communityId, accept);
    if (result.ok) {
      onChanged();
      return;
    }
    setRunning(null);
    setError(result.message);
  }

  const headline = `${transfer.fromName} wants to make you the owner`;

  return (
    <View>
      <LinearGradient
        colors={[HEADER_START, HEADER_END]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ borderRadius: 16, overflow: "hidden", padding: 16 }}
      >
        <View accessible accessibilityLabel={headline} className="flex-row items-center">
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="h-11 w-11 items-center justify-center rounded-full bg-white/20"
          >
            <MaterialCommunityIcons name="crown-outline" size={24} color={ON_PRIMARY} />
          </View>
          <Text className="ml-3 flex-1 font-body-medium text-base leading-6 text-on-primary">
            {headline}
          </Text>
        </View>
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1">
            <CardButton
              label="Accept"
              tone="light"
              loading={running === "accept"}
              disabled={running === "decline"}
              onPress={() => void answer(true)}
            />
          </View>
          <View className="flex-1">
            <CardButton
              label="Decline"
              tone="dark"
              loading={running === "decline"}
              disabled={running === "accept"}
              onPress={() => void answer(false)}
            />
          </View>
        </View>
      </LinearGradient>
      {error ? (
        <View className="mt-3">
          <FormError message={error} />
        </View>
      ) : null}
    </View>
  );
}

type CardButtonProps = {
  label: string;
  // light: white fill with blue text (Accept). dark: navy tint with white text (Decline).
  tone: "light" | "dark";
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
};

// The two buttons on the gradient. The shared Button has no variant for a colored surface, so
// this small one is private to the card. Same 48 px height and 8 px corners as the shared Button.
function CardButton({ label, tone, loading, disabled, onPress }: CardButtonProps) {
  const light = tone === "light";
  const inactive = loading || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={inactive ? undefined : onPress}
      className={
        (light
          ? "min-h-[48px] items-center justify-center rounded-lg bg-white px-4 active:opacity-90"
          : "min-h-[48px] items-center justify-center rounded-lg px-4 active:opacity-80") +
        (disabled ? " opacity-60" : "")
      }
      style={light ? undefined : { backgroundColor: DECLINE_FILL }}
    >
      {loading ? (
        <ActivityIndicator color={light ? HEADER_START : ON_PRIMARY} />
      ) : (
        <Text
          className={
            light
              ? "font-body-medium text-base text-primary"
              : "font-body-medium text-base text-on-primary"
          }
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
