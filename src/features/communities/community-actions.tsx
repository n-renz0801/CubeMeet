import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { feel } from "@/lib/feel";

import { joinsAtOnce } from "./communities-api";
import type { CommunityDetail } from "./community-detail-api";
import { respondToCommunityInvitation } from "./community-invitations-api";
import {
  cancelJoinRequest,
  joinCommunity,
  type MembershipResult,
} from "./community-membership-api";
import { respondToOwnershipTransfer } from "./community-transfers-api";

type Action = {
  label: string;
  // Spoken when it worked.
  done: string;
  quiet?: boolean;
  run: () => Promise<MembershipResult>;
};

// What this person can do at the bottom of the page. An offer to run it comes before an invitation.
function actionsFor(detail: CommunityDetail): Action[] {
  const { id, name, relation, membershipType } = detail;
  if (detail.transfer) {
    return [
      {
        label: "Become owner",
        done: "You run " + name,
        run: () => respondToOwnershipTransfer(id, true),
      },
      {
        label: "Decline",
        done: "Offer declined",
        quiet: true,
        run: () => respondToOwnershipTransfer(id, false),
      },
    ];
  }
  if (detail.invitation) {
    return [
      {
        label: "Join",
        done: "You\u2019re in " + name,
        run: () => respondToCommunityInvitation(id, true),
      },
      {
        label: "Decline",
        done: "Invitation declined",
        quiet: true,
        run: () => respondToCommunityInvitation(id, false),
      },
    ];
  }
  if (relation === "pending") {
    return [
      {
        label: "Take back request",
        done: "Request taken back",
        quiet: true,
        run: () => cancelJoinRequest(id),
      },
    ];
  }
  if (relation === "none") {
    const open = joinsAtOnce(membershipType);
    return [
      {
        label: open ? "Join" : "Ask to join",
        done: open ? "You\u2019re in " + name : "Request sent",
        run: () => joinCommunity(id),
      },
    ];
  }
  return [];
}

export function hasActions(detail: CommunityDetail): boolean {
  return actionsFor(detail).length > 0;
}

// The buttons at the bottom: join, answer, or take the request back.
export function CommunityActions({
  detail,
  onChanged,
}: {
  detail: CommunityDetail;
  onChanged: () => Promise<void>;
}) {
  const [running, setRunning] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function perform({ label, done, run }: Action) {
    if (running !== null) return;
    setProblem(null);
    setRunning(label);
    const result = await run();
    if (result.ok) {
      feel.done();
      AccessibilityInfo.announceForAccessibility(done);
      await onChanged();
    } else setProblem(result.message);
    setRunning(null);
  }

  return (
    <View className="gap-2.5">
      {problem ? <Note kind="problem" text={problem} /> : null}
      {actionsFor(detail).map((action) => (
        <Button
          key={action.label}
          label={action.label}
          variant={action.quiet ? "secondary" : "primary"}
          large
          loading={running === action.label}
          disabled={running !== null && running !== action.label}
          onPress={() => void perform(action)}
        />
      ))}
    </View>
  );
}
