import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import { fetchRoundResults } from "./round-results-api";
import {
  changeRoundFormat,
  FORMAT_ATTEMPTS,
  formatName,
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

// What the person confirms before a format change with saved solves, or before reopening a
// Completed round. Empty when neither applies.
function warnings(round: Round, status: RoundStatus, format: RoundFormat, hasSolves: boolean) {
  const lines: string[] = [];
  if (format !== round.format && hasSolves) {
    const before = FORMAT_ATTEMPTS[round.format];
    const after = FORMAT_ATTEMPTS[format];
    lines.push(formatName(round.format) + " changes to " + formatName(format) + ".");
    lines.push(
      after === 1 ? "Only the first attempt counts." : "The first " + after + " attempts count.",
    );
    if (after > before) {
      lines.push("More attempts are needed. The average stays blank until they\u2019re complete.");
    } else if (after < before) {
      lines.push("Extra attempts are kept but not counted.");
    }
    lines.push("Rankings may change.");
  }
  if (round.status === "completed" && status !== "completed") {
    lines.push("Existing solves are kept. Participants can enter times again.");
  }
  return lines;
}

// The Edit round sheet (Phase 7 slice 7b): a round's status (any direction, by hand) and its solve
// format. Save sends only what changed, the format first. The screen mounts this sheet only while
// a round is being edited, so the choices always start from that round's saved values. A risky
// change shows a confirmation step first (slice 8d). After a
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
  // The lines of the confirmation step; null while choosing.
  const [confirming, setConfirming] = useState<string[] | null>(null);

  const changed = status !== round.status || format !== round.format;

  function handleClose() {
    if (!busy) onClose();
  }

  async function save() {
    if (busy || !changed) return;
    setErrorText(null);
    setBusy(true);
    if (confirming === null) {
      let hasSolves = false;
      if (format !== round.format) {
        const results = await fetchRoundResults(round.id);
        if (!results.ok) {
          setBusy(false);
          setErrorText(
            "Couldn\u2019t check the saved solves. Check your connection and try again.",
          );
          return;
        }
        hasSolves = results.rows.some((row) => row.attempts.length > 0);
      }
      const lines = warnings(round, status, format, hasSolves);
      if (lines.length > 0) {
        setBusy(false);
        setConfirming(lines);
        return;
      }
    }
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
        <View className="gap-2">
          <PillButton
            label={confirming === null ? "Save changes" : "Confirm changes"}
            variant="primary"
            icon="checkmark"
            loading={busy}
            disabled={!changed}
            onPress={() => void save()}
          />
          {confirming !== null ? (
            <PillButton
              label="Back"
              variant="tonal"
              disabled={busy}
              onPress={() => {
                setConfirming(null);
                setErrorText(null);
              }}
            />
          ) : null}
        </View>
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
      {confirming !== null ? (
        <View
          accessibilityLiveRegion="polite"
          style={CARD_SHADOW}
          className="gap-2 rounded-2xl bg-card p-4"
        >
          {confirming.map((line) => (
            <Text key={line} className="font-body text-base text-ink">
              {line}
            </Text>
          ))}
        </View>
      ) : (
        <>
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
        </>
      )}
    </BottomSheet>
  );
}
