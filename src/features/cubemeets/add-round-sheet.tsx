import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Sheet } from "@/components/ui/sheet";

import { OptionGroup } from "./option-group";
import { QualificationPicker } from "./qualification-picker";
import {
  addRound,
  DEFAULT_FORMAT,
  DEFAULT_RULE,
  ROUND_FORMATS,
  setRoundQualification,
  type QualifyRule,
  type RoundFormat,
} from "./rounds-api";

// The Add round sheet (Phase 7 slice 7b): the solve format is picked here, Average of 5
// preselected (owner decision, 21 Dec 2026). Confirm adds the round as the next number of the
// event, Upcoming. A failure shows its reason above the choices and keeps the sheet open; an
// out-of-date page also reads the screen again. Mounted only while it is open.
export function AddRoundSheet({
  cubemeetId,
  eventCode,
  eventName,
  nextNumber,
  onClose,
  onAdded,
  onStale,
}: {
  cubemeetId: string;
  eventCode: string;
  eventName: string;
  nextNumber: number;
  onClose: () => void;
  onAdded: () => void;
  onStale: () => void;
}) {
  const [format, setFormat] = useState<RoundFormat>(DEFAULT_FORMAT);
  const [rule, setRule] = useState<QualifyRule>(DEFAULT_RULE);
  const [busy, setBusy] = useState(false);
  // True when the round was added but its rule was not saved: adding again would add a second one.
  const [added, setAdded] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  function handleClose() {
    if (!busy) onClose();
  }

  async function confirm() {
    if (busy) return;
    setErrorText(null);
    setBusy(true);
    const result = await addRound(cubemeetId, eventCode, format);
    if (!result.ok) {
      setBusy(false);
      setErrorText(result.message);
      if (result.stale) onStale();
      return;
    }
    onAdded();
    if (rule.method !== "all") {
      const saved = await setRoundQualification(result.roundId, rule);
      if (!saved.ok) {
        setBusy(false);
        setAdded(true);
        setErrorText(
          "The round was added, but who advances wasn\u2019t saved. Edit the round to set it.",
        );
        return;
      }
    }
    onClose();
  }

  return (
    <Sheet
      visible
      title={eventName + " round " + nextNumber}
      onClose={handleClose}
      footer={
        <Button
          label={added ? "Done" : "Add round"}
          loading={busy}
          onPress={added ? handleClose : () => void confirm()}
        />
      }
    >
      <View className="gap-5">
        {errorText ? <FormError message={errorText} /> : null}
        <OptionGroup
          icon="stopwatch"
          title="Solve format"
          options={ROUND_FORMATS}
          value={format}
          disabled={busy || added}
          onChange={setFormat}
        />
        <QualificationPicker value={rule} disabled={busy || added} onChange={setRule} />
      </View>
    </Sheet>
  );
}
