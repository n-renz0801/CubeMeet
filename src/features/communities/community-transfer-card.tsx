import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { colors } from "@/theme/colors";

import type { CommunityTransfer } from "./community-detail-api";
import { respondToOwnershipTransfer } from "./community-transfers-api";

type TransferCardProps = {
  communityId: string;
  transfer: CommunityTransfer;
  // Called after Accept or Decline worked: the screen reloads. The card is keyed by the reload
  // count, so it is replaced (or removed) with the new state.
  onChanged: () => void;
};

// The card for the person who is offered ownership: a pale blue card with a crown circle,
// "<name> wants to make you the owner", Accept and Decline. There is no second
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
      <View className="rounded-2xl bg-primary/10 p-4">
        <View accessible accessibilityLabel={headline} className="flex-row items-center">
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="h-11 w-11 items-center justify-center rounded-full bg-card"
          >
            <MaterialCommunityIcons name="crown" size={24} color={colors.primary} />
          </View>
          <Text className="ml-3 flex-1 font-body-medium text-base text-ink">{headline}</Text>
        </View>
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1">
            <Button
              label="Accept"
              large
              loading={running === "accept"}
              disabled={running === "decline"}
              onPress={() => void answer(true)}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Decline"
              variant="tonal"
              large
              loading={running === "decline"}
              disabled={running === "accept"}
              onPress={() => void answer(false)}
            />
          </View>
        </View>
      </View>
      {error ? (
        <View className="mt-3">
          <FormError message={error} />
        </View>
      ) : null}
    </View>
  );
}
