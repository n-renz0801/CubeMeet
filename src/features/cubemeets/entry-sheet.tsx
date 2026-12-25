import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { MenuButton } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Card, rowDivider } from "@/components/ui/card";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

import { removeRoundEntry, resetPersonSolves } from "./round-entries-api";
import { formatTime } from "./round-results-api";
import { ScramblePreview } from "./scramble-preview";
import { fetchEntryScrambles, giveRedo, type EntryScrambles } from "./scrambles-api";
import { SolveTimer } from "./solve-timer";
import {
  csToText,
  deleteSolve,
  fetchSolves,
  saveSolve,
  textToCs,
  typeKey,
  type Solve,
  type SolveKind,
  type SolveResult,
} from "./solves-api";

function solveText(solve: Solve | undefined): string {
  if (!solve) return "\u2013";
  if (solve.kind !== "time" || solve.cs === null) return solve.kind.toUpperCase();
  return formatTime(solve.cs) + (solve.plus2 ? " +2" : "");
}

// A pill that is on or off. The chosen one is filled and announced as selected.
function Choice({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={
        "min-h-11 flex-1 items-center justify-center rounded-full px-2 " +
        (selected ? "bg-primary" : "bg-primary/10 active:bg-primary/20")
      }
    >
      <Text className={"font-body-medium text-base " + (selected ? "text-white" : "text-ink")}>
        {label}
      </Text>
    </Pressable>
  );
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", ":"];
const KEY_NAMES: Record<string, string> = { ".": "Period", ":": "Colon, for minutes" };

// The sheet's own number pad, so the phone keyboard never covers the sheet.
function Keypad({ disabled, onKey }: { disabled: boolean; onKey: (key: string) => void }) {
  return (
    <View className="mt-3 flex-row flex-wrap justify-between gap-y-2">
      {KEYS.map((key) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={KEY_NAMES[key] ?? key}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => onKey(key)}
          style={[CARD_SHADOW, { width: "32%" }]}
          className="h-12 items-center justify-center rounded-[10px] bg-card active:bg-primary/10"
        >
          <Text className="font-heading-extrabold text-xl text-ink">{key}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// The rarer things to do with a person's attempts. They live behind the "..." of the sheet, and each
// says what it does before it runs.
type Extra = "redo" | "delete" | "reset" | "remove";
type ExtraAction = {
  key: Extra;
  label: string;
  icon: "shuffle" | "trash" | "refresh" | "person-remove";
  // What happens, shown before the confirm button.
  message: string;
  confirm: string;
  run: () => void;
};

// One person's attempts in a round (Phase 8 slice 8c). Saving moves to the next empty attempt and
// closes the sheet when there is none.
export function EntrySheet({
  roundId,
  eventCode,
  profileId,
  name,
  required,
  organizer,
  completed,
  onClose,
  onChanged,
}: {
  roundId: string;
  eventCode: string;
  profileId: string;
  name: string;
  required: number;
  organizer: boolean;
  // A change to a Completed round is a correction and takes a second tap.
  completed: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const attempts = Array.from({ length: required }, (_, index) => index + 1);
  const [solves, setSolves] = useState<Solve[] | null>(null);
  const [selected, setSelected] = useState(1);
  const [kind, setKind] = useState<SolveKind>("time");
  const [typed, setTyped] = useState("");
  const [plus2, setPlus2] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  // What the sheet shows: the attempts, the "..." list, or the question of one of its actions.
  const [panel, setPanel] = useState<"entry" | "more" | Extra>("entry");
  const [message, setMessage] = useState("");
  const [timing, setTiming] = useState(false);
  const [scrambles, setScrambles] = useState<EntryScrambles | null>(null);

  // Read again after every change: a participant's next scramble appears once a time is saved.
  function loadScrambles() {
    void fetchEntryScrambles(roundId, profileId, organizer).then(setScrambles);
  }

  // Shows one attempt in the fields.
  function pick(attempt: number, list: Solve[]) {
    const solve = list.find((item) => item.attempt === attempt);
    setSelected(attempt);
    setKind(solve?.kind ?? "time");
    setTyped(solve && solve.cs !== null ? csToText(solve.cs) : "");
    setPlus2(solve?.plus2 ?? false);
    setConfirmSave(false);
    setPanel("entry");
    setMessage("");
  }

  useEffect(() => {
    let active = true;
    void fetchEntryScrambles(roundId, profileId, organizer).then((next) => {
      if (active) setScrambles(next);
    });
    void fetchSolves(roundId, profileId).then((list) => {
      if (!active) return;
      if (list === null) {
        setMessage("Couldn\u2019t load the attempts. Close this and try again.");
        return;
      }
      setSolves(list);
      const numbers = Array.from({ length: required }, (_, index) => index + 1);
      pick(numbers.find((number) => !list.some((item) => item.attempt === number)) ?? 1, list);
    });
    return () => {
      active = false;
    };
  }, [roundId, profileId, required, organizer]);

  const saved = solves?.find((item) => item.attempt === selected);
  // Only organizers change a DNS.
  const locked = solves === null || (!organizer && saved?.kind === "dns");
  const cs = kind === "time" ? textToCs(typed) : null;
  const canSave = !locked && !busy && (kind !== "time" || cs !== null);
  const badTime = kind === "time" && typed !== "" && cs === null;

  function finish(result: SolveResult, next: () => void) {
    setBusy(false);
    if (result.ok) {
      onChanged();
      next();
      return;
    }
    setMessage(result.message);
    if (result.stale) onChanged();
  }

  function press(key: string) {
    setMessage("");
    setConfirmSave(false);
    setTyped((value) => typeKey(value, key));
  }

  // Shows a saved solve, then goes to the next empty attempt or closes when there is none.
  function moveOn(solve: Solve) {
    loadScrambles();
    const list = [...(solves ?? []).filter((item) => item.attempt !== solve.attempt), solve];
    setSolves(list);
    const empty = attempts.find((number) => !list.some((item) => item.attempt === number));
    if (empty === undefined) onClose();
    else pick(empty, list);
  }

  function save() {
    if (!canSave || solves === null) return;
    if (completed && !confirmSave) {
      setConfirmSave(true);
      return;
    }
    setConfirmSave(false);
    const solve: Solve = { attempt: selected, kind, cs, plus2: kind === "time" && plus2 };
    setBusy(true);
    setMessage("");
    void saveSolve(roundId, profileId, solve).then((result) => finish(result, () => moveOn(solve)));
  }

  // The timer saves by itself and stays open on the result until the person leaves it.
  function saveTimed(solve: Solve) {
    return saveSolve(roundId, profileId, solve).then((result) => {
      if (result.ok || result.stale) onChanged();
      return result;
    });
  }

  function remove() {
    if (busy || solves === null) return;
    setBusy(true);
    void deleteSolve(roundId, profileId, selected).then((result) =>
      finish(result, () => {
        const list = solves.filter((item) => item.attempt !== selected);
        setSolves(list);
        pick(selected, list);
        loadScrambles();
      }),
    );
  }

  // Takes the person out of the round and deletes their solves in it.
  function removeFromRound() {
    if (busy || solves === null) return;
    setBusy(true);
    void removeRoundEntry(roundId, profileId).then((result) => finish(result, onClose));
  }

  // Deletes all of this person's solves in the round. They stay in the round.
  function reset() {
    if (busy || solves === null) return;
    setBusy(true);
    void resetPersonSolves(roundId, profileId).then((result) =>
      finish(result, () => {
        setSolves([]);
        pick(1, []);
        loadScrambles();
      }),
    );
  }

  const solveCount = solves?.length ?? 0;
  const scramble = scrambles?.byAttempt.get(selected);

  function redo() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    void giveRedo(roundId, profileId, selected).then((result) => {
      setBusy(false);
      if (result.ok) setPanel("entry");
      else setMessage(result.message);
      if (result.ok || result.stale) {
        loadScrambles();
        onChanged();
      }
    });
  }

  const actions: ExtraAction[] = [];
  if (organizer && scrambles?.hasSpare && solves !== null && !saved) {
    actions.push({
      key: "redo",
      label: "Give redo scramble",
      icon: "shuffle",
      message: "They get the next spare for attempt " + selected + ". It can\u2019t be undone.",
      confirm: "Give redo scramble",
      run: redo,
    });
  }
  if (saved && !locked) {
    actions.push({
      key: "delete",
      label: "Delete attempt " + selected,
      icon: "trash",
      message: "The " + solveText(saved) + " of attempt " + selected + " will be deleted.",
      confirm: "Delete attempt " + selected,
      run: remove,
    });
  }
  if (organizer && solveCount > 0) {
    actions.push({
      key: "reset",
      label: "Reset this person\u2019s solves",
      icon: "refresh",
      message:
        "All " +
        (solveCount === 1 ? "1 solve" : solveCount + " solves") +
        " in this round will be deleted. They stay in the round.",
      confirm: "Reset solves",
      run: reset,
    });
  }
  if (organizer && solves !== null) {
    actions.push({
      key: "remove",
      label: "Remove from round",
      icon: "person-remove",
      message:
        solveCount > 0
          ? "Their " +
            solveCount +
            (solveCount === 1 ? " solve" : " solves") +
            " in this round will be deleted."
          : "They will be removed from this round.",
      confirm: "Remove from round",
      run: removeFromRound,
    });
  }
  const asked = actions.find((action) => action.key === panel);
  const entering = panel === "entry" || (panel !== "more" && asked === undefined);

  // Close, the dimmed area and Android Back leave the "..." list first, then the sheet.
  function handleClose() {
    if (busy) return;
    if (entering) {
      onClose();
      return;
    }
    setMessage("");
    setPanel("entry");
  }

  const note =
    message !== ""
      ? message
      : entering && badTime
        ? "That isn\u2019t a valid time."
        : entering && solves !== null && locked
          ? "Only organizers can change a DNS."
          : null;

  return (
    <Sheet
      visible
      title={name}
      onClose={handleClose}
      titleRight={
        entering && actions.length > 0 ? (
          <MenuButton
            label={"More for " + name}
            onPress={() => {
              setMessage("");
              setPanel("more");
            }}
          />
        ) : null
      }
      footer={
        <View className="gap-2">
          {note ? (
            <Text accessibilityLiveRegion="polite" className="font-body text-sm text-error">
              {note}
            </Text>
          ) : null}
          {entering ? (
            <>
              {completed ? (
                <Text accessibilityLiveRegion="polite" className="font-body text-sm text-ink">
                  This round is completed. Results will recalculate.
                </Text>
              ) : null}
              <Button
                label={!completed ? "Save" : confirmSave ? "Tap again to save" : "Save correction"}
                loading={busy}
                disabled={!canSave}
                onPress={save}
              />
            </>
          ) : (
            <>
              {asked ? (
                <Button
                  label={asked.confirm}
                  variant="danger"
                  large
                  loading={busy}
                  onPress={asked.run}
                />
              ) : null}
              <Button
                label={asked ? "Cancel" : "Back"}
                variant="tonal"
                large
                disabled={busy}
                onPress={handleClose}
              />
            </>
          )}
        </View>
      }
    >
      {asked ? (
        <Text accessibilityRole="alert" className="py-2 font-body text-base leading-6 text-ink">
          {asked.message}
        </Text>
      ) : null}
      {panel === "more" ? (
        <Card>
          {actions.map((action, index) => (
            <Pressable
              key={action.key}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={() => setPanel(action.key)}
              className={
                "min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5" +
                rowDivider(index === 0)
              }
            >
              <Ionicons name={action.icon} size={22} color={colors.error} />
              <Text className="flex-1 font-body-medium text-base text-error">{action.label}</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}
      {entering ? (
        <>
          <View className="mb-4 flex-row gap-2">
            {attempts.map((number) => {
              const text = solveText(solves?.find((item) => item.attempt === number));
              const on = number === selected;
              return (
                <Pressable
                  key={number}
                  accessibilityRole="button"
                  accessibilityLabel={
                    "Attempt " + number + ", " + (text === "\u2013" ? "empty" : text)
                  }
                  accessibilityState={{ selected: on }}
                  disabled={solves === null || busy}
                  onPress={() => solves !== null && pick(number, solves)}
                  style={CARD_SHADOW}
                  className={
                    "min-h-[52px] flex-1 items-center justify-center rounded-[10px] px-1 " +
                    (on ? "bg-primary" : "bg-card")
                  }
                >
                  <Text className={"font-body text-sm " + (on ? "text-white" : "text-gray-600")}>
                    {number}
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className={"font-body-medium text-sm " + (on ? "text-white" : "text-ink")}
                  >
                    {text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {scramble !== undefined ? (
            <View style={CARD_SHADOW} className="mb-3 rounded-2xl bg-card px-4 py-3">
              <Text className="font-body text-sm text-gray-600">{"Scramble " + selected}</Text>
              <Text selectable className="font-heading-extrabold text-lg text-ink">
                {scramble}
              </Text>
              <ScramblePreview event={eventCode} scramble={scramble} />
            </View>
          ) : null}
          <View className="mb-3 flex-row gap-2">
            {(organizer ? ["time", "dnf", "dns"] : ["time", "dnf"]).map((value) => (
              <Choice
                key={value}
                label={value === "time" ? "Time" : value.toUpperCase()}
                selected={kind === value}
                disabled={locked || busy}
                onPress={() => {
                  setKind(value as SolveKind);
                  setConfirmSave(false);
                }}
              />
            ))}
          </View>
          {kind === "time" ? (
            <View>
              <View className="flex-row items-center gap-2">
                <View className="min-h-[52px] flex-[2] flex-row items-center rounded-[10px] border border-gray-500 bg-card">
                  <View className="w-11" />
                  <Text
                    accessibilityLiveRegion="polite"
                    accessibilityLabel={"Time of attempt " + selected + ", " + (typed || "empty")}
                    className={
                      "flex-1 text-center font-heading-extrabold text-2xl " +
                      (typed === "" ? "text-gray-500" : "text-ink")
                    }
                  >
                    {typed || "0.00"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete last character"
                    disabled={locked || busy}
                    onPress={() => press("delete")}
                    onLongPress={() => {
                      setTyped("");
                      setConfirmSave(false);
                    }}
                    className="h-11 w-11 items-center justify-center"
                  >
                    <Ionicons name="backspace" size={22} color={colors.navy} />
                  </Pressable>
                </View>
                <Choice
                  label="+2"
                  selected={plus2}
                  disabled={locked || busy}
                  onPress={() => {
                    setPlus2((value) => !value);
                    setConfirmSave(false);
                  }}
                />
              </View>
              <Keypad disabled={locked || busy} onKey={press} />
              {/* The timer fills an empty attempt; it never replaces or corrects a saved one. */}
              {!completed && !saved && !locked ? (
                <View className="mt-3">
                  <Button
                    label="Use timer"
                    icon="stopwatch"
                    variant="tonal"
                    large
                    disabled={busy}
                    onPress={() => setTiming(true)}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}
      {timing ? (
        <SolveTimer
          name={name}
          attempt={selected}
          scramble={scramble}
          onSave={saveTimed}
          onDone={(solve) => {
            setTiming(false);
            moveOn(solve);
          }}
          onClose={() => setTiming(false)}
        />
      ) : null}
    </Sheet>
  );
}
