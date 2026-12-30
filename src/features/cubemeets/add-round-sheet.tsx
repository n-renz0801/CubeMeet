import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { feel } from "@/lib/feel";

import { AdvanceChoice, FormatChoice } from "./live/round-choices";
import {
  addRound,
  DEFAULT_FORMAT,
  DEFAULT_RULE,
  setRoundQualification,
  type QualifyRule,
  type RoundFormat,
} from "./rounds-api";

// Adds a round after the last one of an event, with an average of 5 already picked. A failure says why
// and keeps the sheet open. Mounted only while it is open.
export function AddRoundSheet({
  cubemeetId,
  eventCode,
  nextNumber,
  onClose,
  onAdded,
  onStale,
}: {
  cubemeetId: string;
  eventCode: string;
  nextNumber: number;
  onClose: () => void;
  onAdded: (roundId: string) => void;
  // The page was out of date.
  onStale: () => void;
}) {
  const [format, setFormat] = useState<RoundFormat>(DEFAULT_FORMAT);
  const [rule, setRule] = useState<QualifyRule>(DEFAULT_RULE);
  const [busy, setBusy] = useState(false);
  // The round was added but its rule was not saved: adding again would make a second one.
  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function close() {
    if (!busy) onClose();
  }

  async function add() {
    if (busy) return;
    setMessage(null);
    setBusy(true);
    const result = await addRound(cubemeetId, eventCode, format);
    if (!result.ok) {
      setBusy(false);
      setMessage(result.message);
      if (result.stale) onStale();
      return;
    }
    if (rule.method !== "all") {
      const saved = await setRoundQualification(result.roundId, rule);
      if (!saved.ok) {
        setBusy(false);
        setAdded(true);
        setMessage("The round was added, but who advances wasn\u2019t saved. Set it in the round.");
        onAdded(result.roundId);
        return;
      }
    }
    feel.done();
    onAdded(result.roundId);
    onClose();
  }

  return (
    <Sheet
      visible
      title={"Round " + nextNumber}
      onClose={close}
      footer={
        <Button
          label={added ? "Done" : "Add round"}
          loading={busy}
          onPress={added ? close : () => void add()}
        />
      }
    >
      <View className="gap-6">
        {message ? <Note kind="problem" text={message} /> : null}
        <FormatChoice value={format} disabled={busy || added} onChange={setFormat} />
        <AdvanceChoice value={rule} disabled={busy || added} onChange={setRule} />
      </View>
    </Sheet>
  );
}
