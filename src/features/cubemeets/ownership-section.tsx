import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { savedText } from "./cubemeets-list";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { fetchPendingOffer, withdrawOffer, type PendingOffer } from "./ownership-offers-api";
import { WithdrawOfferDialog } from "./withdraw-offer-dialog";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const QUIET_TEXT = "#475066";

// Screen 16, frame B, on the Organizers screen: for the creator of an Upcoming or Ongoing
// Cubemeet, a quiet "Transfer ownership" row that opens the picker; while an offer is pending, a
// "Pending offer" card with the recipient, one plain sentence, when it was sent and a Withdraw
// action. The offer is read from the database each time this screen is focused (the picker sends
// it and comes back). If the read fails the plain row is shown; sending then reports a pending
// offer by itself. All wording was approved by the owner (session 65).
export function OwnershipSection({ cubemeetId }: { cubemeetId: string }) {
  const [offer, setOffer] = useState<PendingOffer | null>(null);
  const [checked, setChecked] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  const [now, setNow] = useState(0);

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

  function openWithdraw() {
    setPhase("ready");
    setWithdrawOpen(true);
  }

  function closeWithdraw() {
    if (phase === "working") return;
    setWithdrawOpen(false);
    setPhase("ready");
  }

  function confirmWithdraw() {
    if (phase === "working") return;
    setPhase("working");
    withdrawOffer(cubemeetId).then((result) => {
      if (!result.ok) {
        setPhase("error");
        return;
      }
      setOffer(null);
      setWithdrawOpen(false);
      setPhase("ready");
    });
  }

  return (
    <View>
      <View className="mb-2 mt-6 flex-row items-center gap-2 px-1">
        <Ionicons name={offer ? "time-outline" : "swap-horizontal"} size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {offer ? "Pending offer" : "Ownership"}
        </Text>
      </View>

      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {!checked ? (
          <View
            accessible
            accessibilityLabel="Loading"
            accessibilityState={{ busy: true }}
            className="min-h-[68px] items-center justify-center"
          >
            <ActivityIndicator color={PRIMARY} />
          </View>
        ) : offer ? (
          <View className="px-4 py-3">
            <View className="flex-row items-start gap-3">
              <Avatar name={offer.to.name} path={offer.to.avatarPath} size={44} />
              <View className="flex-1">
                <Text numberOfLines={3} className="font-body-medium text-base text-ink">
                  {"Offer sent to " + offer.to.name}
                </Text>
                <Text className="mt-0.5 font-body text-sm leading-5 text-gray-600">
                  Waiting for a reply. You are still the creator.
                </Text>
              </View>
            </View>
            <View className="mt-1 flex-row items-center justify-between pl-14">
              <Text className="font-body text-sm text-gray-600">
                {now === 0 ? "" : "Sent " + savedText(offer.sentAt, now)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Withdraw the offer to " + offer.to.name}
                onPress={openWithdraw}
                className="min-h-11 justify-center px-1 active:opacity-70"
              >
                <Text className="font-body-medium text-base text-primary">Withdraw</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Transfer ownership. Choose a new creator."
            onPress={() =>
              router.push({ pathname: "/cubemeet-transfer", params: { id: cubemeetId } })
            }
            className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:opacity-80"
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10"
            >
              <Ionicons name="swap-horizontal" size={22} color={PRIMARY} />
            </View>
            <View className="flex-1">
              <Text className="font-body-medium text-base text-ink">Transfer ownership</Text>
              <Text className="font-body text-sm text-gray-600">Choose a new creator</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
          </Pressable>
        )}
      </View>

      <WithdrawOfferDialog
        visible={withdrawOpen}
        name={offer?.to.name ?? ""}
        phase={phase}
        onCancel={closeWithdraw}
        onConfirm={confirmWithdraw}
      />
    </View>
  );
}
