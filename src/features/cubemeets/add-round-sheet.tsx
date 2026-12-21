import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View } from "react-native";

import { PillButton } from "./cubemeet-parts";
import {
  addRound,
  DEFAULT_FORMAT,
  ROUND_FORMATS,
  type ChangeRoundsResult,
  type RoundFormat,
} from "./rounds-api";
import { BottomSheet, OptionGroup } from "./rounds-parts";

// Plain color strings (icons and styles need them).
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

// The Add round sheet (Phase 7 slice 7b): the solve format is picked here, Average of 5
// preselected (owner decision, 21 Dec 2026). Confirm adds the round as the next number of the
// event, Upcoming. A failure shows its reason above the choices and keeps the sheet open; an
// out-of-date page also reads the screen again.
export function AddRoundSheet({
  visible,
  cubemeetId,
  eventCode,
  nextNumber,
  onClose,
  onAdded,
  onStale,
}: {
  visible: boolean;
  cubemeetId: string;
  eventCode: string;
  nextNumber: number;
  onClose: () => void;
  onAdded: () => void;
  onStale: () => void;
}) {
  const [format, setFormat] = useState<RoundFormat>(DEFAULT_FORMAT);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  function handleClose() {
    if (busy) return;
    setFormat(DEFAULT_FORMAT);
    setErrorText(null);
    onClose();
  }

  function confirm() {
    if (busy) return;
    setErrorText(null);
    setBusy(true);
    void addRound(cubemeetId, eventCode, format).then((result: ChangeRoundsResult) => {
      setBusy(false);
      if (!result.ok) {
        setErrorText(result.message);
        if (result.stale) onStale();
        return;
      }
      setFormat(DEFAULT_FORMAT);
      onAdded();
      onClose();
    });
  }

  return (
    <BottomSheet
      visible={visible}
      title={"Add round " + nextNumber}
      closeLabel="Close add round"
      onClose={handleClose}
      footer={
        <PillButton
          label="Add round"
          variant="primary"
          icon="checkmark"
          loading={busy}
          onPress={confirm}
        />
      }
    >
      {errorText ? (
        <View
          accessibilityRole="alert"
          style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
          className="mb-3 flex-row items-center gap-3 px-3 py-3"
        >
          <Ionicons name="alert-circle" size={22} color={ERROR} />
          <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
            {errorText}
          </Text>
        </View>
      ) : null}
      <OptionGroup
        icon="stopwatch"
        title="Solve format"
        options={ROUND_FORMATS}
        value={format}
        disabled={busy}
        onChange={setFormat}
      />
    </BottomSheet>
  );
}
