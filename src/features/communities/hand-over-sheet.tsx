import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { firstNames } from "@/features/cubemeets/live/names";

import { startOwnershipTransfer } from "./community-transfers-api";

const AFTER_THAT = [
  { key: "stay", label: "Stay a member" },
  { key: "leave", label: "Leave" },
] as const;

// The last question before someone is asked to take over a community: does the owner stay in it? The
// parent mounts it for the chosen person.
export function HandOverSheet({
  communityId,
  person,
  onClose,
  onChanged,
}: {
  communityId: string;
  person: RowPerson;
  onClose: () => void;
  // Reads the page again; the sheet waits for it.
  onChanged: () => Promise<void>;
}) {
  const [after, setAfter] = useState<"stay" | "leave">("stay");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [first] = firstNames([person.name], [person.name]);

  async function handOver() {
    setProblem(null);
    setBusy(true);
    const result = await startOwnershipTransfer(communityId, person.id, after === "leave");
    if (!result.ok) {
      setProblem(result.message);
      setBusy(false);
      return;
    }
    feel.done();
    await onChanged();
    onClose();
  }

  return (
    <Sheet
      visible
      title={"Hand over to " + first}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <View className="gap-2.5">
          {problem !== null ? <Note kind="problem" text={problem} /> : null}
          <Button label="Hand over" large loading={busy} onPress={() => void handOver()} />
        </View>
      }
    >
      <View className="gap-5">
        <Text className="type-body-regular text-neutral">
          {first + " becomes the owner after accepting. What about you?"}
        </Text>
        <SegmentedControl options={AFTER_THAT} value={after} onChange={setAfter} disabled={busy} />
      </View>
    </Sheet>
  );
}
