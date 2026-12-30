import { useState } from "react";
import { Platform, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";

import { ScrambleGenerator } from "./scramble-generator";
import { padKeys, ScramblePad } from "./scramble-pad";
import { addScrambles } from "./scrambles-api";

// The web build cannot make scrambles yet.
const CAN_MAKE = Platform.OS !== "web";

const MODES = [
  { key: "make", label: "Make them" },
  { key: "hand", label: "By hand" },
] as const;

function makesLine(attempts: number, spares: number): string {
  const some = (count: number, word: string) => count + " " + word + (count === 1 ? "" : "s");
  if (attempts === 0 && spares === 0) return "Every attempt has one. This makes 1 more spare.";
  const parts = [];
  if (attempts > 0) parts.push(some(attempts, "scramble"));
  if (spares > 0) parts.push(some(spares, "spare"));
  return "This makes " + parts.join(" and ") + ".";
}

// Filling a round with scrambles: the phone makes what is missing, or they are typed, pasted or
// tapped in, one on each line. The database takes all lines or none.
export function AddScramblesSheet({
  roundId,
  eventCode,
  missing,
  onClose,
  onChanged,
}: {
  roundId: string;
  eventCode: string;
  // How many attempts have none, and how many spares are still planned.
  missing: { attempts: number; spares: number };
  onClose: () => void;
  onChanged: () => void;
}) {
  const [mode, setMode] = useState<"make" | "hand">(CAN_MAKE ? "make" : "hand");
  const [text, setText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<{ text: string; line: boolean } | null>(null);
  const keys = padKeys(eventCode);
  const busy = generating || saving;
  const typed = text.trim() !== "";
  const discard = useConfirmAction<true>(() => ({ ok: true }), onClose);

  function save(lines: string) {
    setSaving(true);
    setProblem(null);
    void addScrambles(roundId, lines).then((result) => {
      setSaving(false);
      setGenerating(false);
      if (result.ok) {
        feel.done();
        onChanged();
        onClose();
        return;
      }
      setProblem({ text: result.message, line: result.line === true });
      if (result.stale) onChanged();
    });
  }

  function change(next: string) {
    setText(next);
    setProblem(null);
  }

  return (
    <Sheet
      visible
      title="Add scrambles"
      onClose={() => {
        if (busy) return;
        if (typed) discard.ask(true);
        else onClose();
      }}
      footer={
        mode === "make" ? (
          <Button
            label="Make"
            large
            loading={busy}
            disabled={!CAN_MAKE}
            onPress={() => {
              setProblem(null);
              setGenerating(true);
            }}
          />
        ) : (
          <Button
            label="Add"
            large
            loading={busy}
            disabled={!typed || problem?.line === true}
            onPress={() => save(text.trimEnd())}
          />
        )
      }
    >
      <View className="gap-5">
        <SegmentedControl
          options={MODES}
          value={mode}
          disabled={busy}
          onChange={(next) => {
            setMode(next);
            setProblem(null);
          }}
        />
        {problem !== null && !(problem.line && mode === "hand") ? (
          <Note kind="problem" text={problem.text} />
        ) : null}
        {mode === "make" ? (
          <Text className="type-body-regular text-muted">
            {CAN_MAKE
              ? makesLine(missing.attempts, missing.spares)
              : "Only the phone app can make them."}
          </Text>
        ) : (
          <>
            <TextField
              label="One scramble on each line"
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              value={text}
              onChangeText={change}
              error={problem?.line ? problem.text : null}
            />
            {keys !== null ? (
              <ScramblePad keys={keys} text={text} disabled={busy} onChange={change} />
            ) : null}
          </>
        )}
      </View>
      {generating && !saving ? (
        <ScrambleGenerator
          eventCode={eventCode}
          count={missing.attempts + missing.spares || 1}
          onDone={(list) => save(list.join("\n"))}
          onError={(reason) => {
            setGenerating(false);
            setProblem({ text: "Couldn\u2019t make them: " + reason, line: false });
          }}
        />
      ) : null}
      <ConfirmDialog
        {...discard.dialog}
        title="Discard these scrambles?"
        message="They are not added yet."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
      />
    </Sheet>
  );
}
