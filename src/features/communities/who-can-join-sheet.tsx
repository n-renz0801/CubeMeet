import { useState } from "react";
import { View } from "react-native";

import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { RoundMark } from "@/components/ui/round-button";
import { Sheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import type { MembershipType } from "./communities-api";
import type { CommunityDetail } from "./community-detail-api";
import { updateCommunity } from "./community-form-api";

// Who can join a community, for its owner. A tap saves and closes. Opening it to anyone also lets in
// everyone who asked, so the row says that first.
export function WhoCanJoinSheet({
  detail,
  onClose,
  onChanged,
}: {
  detail: CommunityDetail;
  onClose: () => void;
  // Reads the page again; the sheet waits for it.
  onChanged: () => Promise<void>;
}) {
  const [saving, setSaving] = useState<MembershipType | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { id, name, description, membershipType, requests } = detail;

  async function choose(type: MembershipType) {
    if (saving !== null) return;
    if (type === membershipType) {
      onClose();
      return;
    }
    setProblem(null);
    setSaving(type);
    const result = await updateCommunity(id, name, description ?? "", type);
    if (!result.ok) {
      setProblem(result.message);
      setSaving(null);
      return;
    }
    feel.done();
    await onChanged();
    onClose();
  }

  const right = (type: MembershipType) =>
    saving === type ? (
      <View className="h-11 w-11 items-center justify-center">
        <Spinner size={20} color={colors.primary} />
      </View>
    ) : saving === null && type === membershipType ? (
      <RoundMark label="Chosen" />
    ) : undefined;

  const waiting =
    requests.length === 0
      ? ""
      : requests.length === 1
        ? ". So does the person who asked"
        : ". So do the " + requests.length + " who asked";

  return (
    <Sheet
      visible
      title="Who can join"
      onClose={() => {
        if (saving === null) onClose();
      }}
    >
      {problem !== null ? (
        <View className="pb-2">
          <Note kind="problem" text={problem} />
        </View>
      ) : null}
      <ListRow
        icon="people"
        title="Anyone"
        detail={"They join right away" + waiting}
        arrow={false}
        right={right("open")}
        disabled={saving !== null}
        onPress={() => void choose("open")}
      />
      <ListRow
        icon="lock"
        title="Ask first"
        detail="You say yes to each person"
        arrow={false}
        right={right("approval")}
        disabled={saving !== null}
        onPress={() => void choose("approval")}
        last
      />
    </Sheet>
  );
}
