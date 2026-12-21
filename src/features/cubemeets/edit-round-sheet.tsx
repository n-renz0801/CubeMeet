import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View } from "react-native";

import { PillButton } from "./cubemeet-parts";
import {
  changeRoundFormat,
  ROUND_FORMATS,
  ROUND_STATUSES,
  setRoundStatus,
  type Round,
  type RoundFormat,
  type RoundStatus,
} from "./rounds-api";
import { BottomSheet, OptionGroup } from "./rounds-parts";

// Plain color strings (icons and styles need them).
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

// The Edit round sheet (Phase 7 slice 7b): a round's status (any direction, by hand) and its solve
// format. Save sends only what changed, the format first. The screen mounts this sheet only while
// a round is being edited, so the choices always start from that round's saved values. After a
// failure the reason shows above the choices; if something was already saved, or the page was out
// of date, the screen reads its list again (`onReload`).
export function EditRoundSheet({
  round,
  onClose,
  onSaved,
  onReload,
}: {
  round: Round;
  onClose: () => void;
  onSaved: () => void;
  onReload: () => void;
}) {
  const [status, setStatus] = useState<RoundStatus>(round.status);
  const [format, setFormat] = useState<RoundFormat>(round.format);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const changed = status !== round.status || format !== round.format;

  function handleClose() {
    if (!busy) onClose();
  }

  async function save() {
    if (busy || !changed) return;
    setErrorText(null);
    setBusy(true);
    let savedSomething = false;
    if (format !== round.format) {
      const result = await changeRoundFormat(round.id, format);
      if (!result.ok) {
        setBusy(false);
        setErrorText(result.message);
        if (result.stale) onReload();
        return;
      }
      savedSomething = true;
    }
    if (status !== round.status) {
      const result = await setRoundStatus(round.id, status);
      if (!result.ok) {
        setBusy(false);
        setErrorText(result.message);
        if (savedSomething || result.stale) onReload();
        return;
      }
    }
    setBusy(false);
    onSaved();
  }

  return (
    <BottomSheet
      visible
      title={"Edit round " + round.number}
      closeLabel="Close edit round"
      onClose={handleClose}
      footer={
        <PillButton
          label="Save changes"
          variant="primary"
          icon="checkmark"
          loading={busy}
          disabled={!changed}
          onPress={() => void save()}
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
        icon="flag"
        title="Status"
        options={ROUND_STATUSES}
        value={status}
        disabled={busy}
        onChange={setStatus}
      />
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
