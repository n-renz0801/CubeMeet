import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { savedText } from "./cubemeets-list";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import {
  SHELL_DELAY_MS,
  WITHDRAW_SHELL_RESULT,
  clearShellOffer,
  getShellOffer,
  type ShellOffer,
} from "./transfer-shell";
import { WithdrawOfferDialog } from "./withdraw-offer-dialog";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const QUIET_TEXT = "#475066";

// Screen 16, frame B, on the Organizers screen (owner choice, session 63): for the creator of an
// Upcoming or Ongoing Cubemeet, a quiet "Transfer ownership" row that opens the picker; while an
// offer is pending, a "Pending offer" card with the recipient, a plain sentence, when it was sent
// and a Withdraw action. SHELL: the offer lives in `transfer-shell.ts` (no database yet), and the
// picker saves it there before coming back, so the offer is read again each time this screen is
// focused. The sentence under the row ("Make someone else the creator") is my choice.
export function OwnershipSection({ cubemeetId }: { cubemeetId: string }) {
  const [offer, setOffer] = useState<ShellOffer | null>(() => getShellOffer(cubemeetId));
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  const [now, setNow] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setOffer(getShellOffer(cubemeetId));
      setNow(Date.now());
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

  // Shell: a fake wait, then the offer is gone (or the failed frame, see WITHDRAW_SHELL_RESULT).
  function confirmWithdraw() {
    if (phase === "working") return;
    setPhase("working");
    setTimeout(() => {
      if (WITHDRAW_SHELL_RESULT === "fail") {
        setPhase("error");
        return;
      }
      clearShellOffer();
      setOffer(null);
      setWithdrawOpen(false);
      setPhase("ready");
    }, SHELL_DELAY_MS);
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
        {offer ? (
          <View className="px-4 py-3">
            <View className="flex-row items-start gap-3">
              <Avatar name={offer.to.name} path={offer.to.avatarPath} size={44} />
              <View className="flex-1">
                <Text numberOfLines={3} className="font-body-medium text-base text-ink">
                  {"Offer sent to " + offer.to.name}
                </Text>
                <Text className="mt-0.5 font-body text-sm leading-5 text-gray-600">
                  Waiting for their answer. You stay the creator until they accept.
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
              <Text className="font-body text-sm text-gray-600">Make someone else the creator</Text>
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
