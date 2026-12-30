import { router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { feel } from "@/lib/feel";

import { joinsAtOnce, membershipTypeOf, type CommunityListItem } from "./communities-api";
import { respondToCommunityInvitation } from "./community-invitations-api";
import { joinCommunity, type MembershipResult } from "./community-membership-api";

type Kind = "join" | "accept" | "decline";
type Busy = { id: string; kind: Kind };

const FAILED: Record<Kind, string> = {
  join: "Couldn\u2019t join",
  accept: "Couldn\u2019t join",
  decline: "Couldn\u2019t decline",
};

export function openCommunity(id: string) {
  router.push({ pathname: "/communities/[id]", params: { id } });
}

// Joining a community and answering an invitation from a row. One at a time. Put `overlays` on the page.
export function useCommunityAnswers(onChanged: () => Promise<void>) {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [failed, setFailed] = useState<(Busy & { reason: string }) | null>(null);

  async function perform(next: Busy, spoken: string, run: () => Promise<MembershipResult>) {
    if (busy !== null) return;
    setBusy(next);
    const result = await run();
    if (result.ok) {
      feel.done();
      AccessibilityInfo.announceForAccessibility(spoken);
      await onChanged();
    }
    setBusy(null);
    if (!result.ok) setFailed({ ...next, reason: result.message });
  }

  const join = (item: CommunityListItem) =>
    perform(
      { id: item.id, kind: "join" },
      joinsAtOnce(membershipTypeOf(item)) ? "You\u2019re in " + item.name : "Request sent",
      () => joinCommunity(item.id),
    );

  const answer = (item: CommunityListItem, accept: boolean) =>
    perform(
      { id: item.id, kind: accept ? "accept" : "decline" },
      accept ? "You\u2019re in " + item.name : "Invitation declined",
      () => respondToCommunityInvitation(item.id, accept),
    );

  const overlays = (
    <ConfirmDialog
      visible={failed !== null}
      tone="primary"
      title={FAILED[failed?.kind ?? "join"]}
      message={failed?.reason}
      confirmLabel="Open it"
      cancelLabel="Close"
      onCancel={() => setFailed(null)}
      onConfirm={() => {
        if (failed) openCommunity(failed.id);
        setFailed(null);
      }}
    />
  );

  return { busy, join, answer, overlays };
}
