import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import { savedText } from "./date-labels";
import { fetchPendingOffer, withdrawOffer, type PendingOffer } from "./ownership-offers-api";

// For the creator of an Upcoming or Ongoing Cubemeet: a quiet "Transfer ownership" row, or the
// pending offer with a way to withdraw it. Read again each time the screen is focused (the picker
// sends the offer and comes back). If the read fails the plain row shows; sending then reports a
// pending offer by itself.
export function OwnershipSection({ cubemeetId }: { cubemeetId: string }) {
  const [offer, setOffer] = useState<PendingOffer | null>(null);
  const [checked, setChecked] = useState(false);
  const [now, setNow] = useState(0);
  const withdraw = useConfirmAction<PendingOffer>(
    () =>
      withdrawOffer(cubemeetId).then((result) => ({
        ok: result.ok,
        message: "Couldn\u2019t withdraw the offer. Try again.",
      })),
    () => setOffer(null),
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      fetchPendingOffer(cubemeetId).then((result) => {
        if (cancelled) return;
        if (result.ok) setOffer(result.offer);
        setNow(Date.now());
        setChecked(true);
      });
      return () => {
        cancelled = true;
      };
    }, [cubemeetId]),
  );

  return (
    <View className="mt-8">
      <SectionHeading icon="key" title="Ownership" />
      <Card>
        {!checked ? (
          <LoadingBlock label="Loading" />
        ) : offer ? (
          <View className="gap-3 p-4">
            <View className="flex-row items-center gap-3">
              <Avatar name={offer.to.name} path={offer.to.avatarPath} size={44} />
              <View className="flex-1">
                <Text numberOfLines={3} className="font-body-medium text-base text-ink">
                  {"Offer sent to " + offer.to.name}
                </Text>
                <Text className="font-body text-sm leading-5 text-gray-600">
                  {(now === 0 ? "" : "Sent " + savedText(offer.sentAt, now) + ". ") +
                    "Waiting for a reply. You are still the creator."}
                </Text>
              </View>
            </View>
            <Button
              label="Withdraw offer"
              variant="tonal"
              accessibilityLabel={"Withdraw the offer to " + offer.to.name}
              onPress={() => withdraw.ask(offer)}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Transfer ownership. Choose a new creator."
            onPress={() =>
              router.push({ pathname: "/cubemeet-transfer", params: { id: cubemeetId } })
            }
            className="min-h-[60px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5"
          >
            <View className="flex-1">
              <Text className="font-body-medium text-base text-ink">Transfer ownership</Text>
              <Text className="font-body text-sm text-gray-600">Choose a new creator</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        )}
      </Card>

      <ConfirmDialog
        {...withdraw.dialog}
        tone="primary"
        title="Withdraw this offer?"
        message={
          (withdraw.target?.to.name ?? "They") +
          " can no longer accept. You can send a new offer later."
        }
        confirmLabel="Withdraw offer"
        cancelLabel="Keep offer"
      />
    </View>
  );
}
