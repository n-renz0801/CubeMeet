import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { removeRoundEntry } from "./round-entries-api";
import { formatTime } from "./round-results-api";
import { BottomSheet } from "./rounds-parts";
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

// One person's attempts in a round (Phase 8 slice 8c). Saving moves to the next empty attempt and
// closes the sheet when there is none.
export function EntrySheet({
  roundId,
  profileId,
  name,
  required,
  organizer,
  onClose,
  onChanged,
}: {
  roundId: string;
  profileId: string;
  name: string;
  required: number;
  organizer: boolean;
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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState("");

  // Shows one attempt in the fields.
  function pick(attempt: number, list: Solve[]) {
    const solve = list.find((item) => item.attempt === attempt);
    setSelected(attempt);
    setKind(solve?.kind ?? "time");
    setTyped(solve && solve.cs !== null ? csToText(solve.cs) : "");
    setPlus2(solve?.plus2 ?? false);
    setConfirmDelete(false);
    setMessage("");
  }

  useEffect(() => {
    let active = true;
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
  }, [roundId, profileId, required]);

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
    setTyped((value) => typeKey(value, key));
  }

  function save() {
    if (!canSave || solves === null) return;
    const solve: Solve = { attempt: selected, kind, cs, plus2: kind === "time" && plus2 };
    setBusy(true);
    setMessage("");
    void saveSolve(roundId, profileId, solve).then((result) =>
      finish(result, () => {
        const list = [...solves.filter((item) => item.attempt !== selected), solve];
        setSolves(list);
        const empty = attempts.find((number) => !list.some((item) => item.attempt === number));
        if (empty === undefined) onClose();
        else pick(empty, list);
      }),
    );
  }

  function remove() {
    if (busy || solves === null) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    void deleteSolve(roundId, profileId, selected).then((result) =>
      finish(result, () => {
        const list = solves.filter((item) => item.attempt !== selected);
        setSolves(list);
        pick(selected, list);
      }),
    );
  }

  // Takes the person out of the round and deletes their solves in it.
  function removeFromRound() {
    if (busy || solves === null) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    setBusy(true);
    void removeRoundEntry(roundId, profileId).then((result) => finish(result, onClose));
  }

  const solveCount = solves?.length ?? 0;

  return (
    <BottomSheet
      visible
      title={name}
      closeLabel="Close entry"
      onClose={onClose}
      footer={
        <View className="gap-2">
          <Button label="Save" loading={busy} disabled={!canSave} onPress={save} />
          {saved && !locked ? (
            <Button
              label={confirmDelete ? "Tap again to delete" : "Delete attempt " + selected}
              variant={confirmDelete ? "danger" : "tonal"}
              disabled={busy}
              onPress={remove}
            />
          ) : null}
          {organizer ? (
            <View className="gap-2">
              {confirmRemove ? (
                <Text accessibilityLiveRegion="polite" className="font-body text-sm text-ink">
                  {solveCount > 0
                    ? "Their " +
                      solveCount +
                      (solveCount === 1 ? " solve" : " solves") +
                      " in this round will be deleted."
                    : "They will be removed from this round."}
                </Text>
              ) : null}
              <Button
                label={confirmRemove ? "Tap again to remove" : "Remove from round"}
                variant={confirmRemove ? "danger" : "tonal"}
                disabled={busy || solves === null}
                onPress={removeFromRound}
              />
            </View>
          ) : null}
        </View>
      }
    >
      <View className="mb-4 flex-row gap-2">
        {attempts.map((number) => {
          const text = solveText(solves?.find((item) => item.attempt === number));
          const on = number === selected;
          return (
            <Pressable
              key={number}
              accessibilityRole="button"
              accessibilityLabel={"Attempt " + number + ", " + (text === "\u2013" ? "empty" : text)}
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
      <View className="mb-3 flex-row gap-2">
        {(organizer ? ["time", "dnf", "dns"] : ["time", "dnf"]).map((value) => (
          <Choice
            key={value}
            label={value === "time" ? "Time" : value.toUpperCase()}
            selected={kind === value}
            disabled={locked || busy}
            onPress={() => setKind(value as SolveKind)}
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
                onLongPress={() => setTyped("")}
                className="h-11 w-11 items-center justify-center"
              >
                <Ionicons name="backspace" size={22} color="#1B3FB8" />
              </Pressable>
            </View>
            <Choice
              label="+2"
              selected={plus2}
              disabled={locked || busy}
              onPress={() => setPlus2((value) => !value)}
            />
          </View>
          <Keypad disabled={locked || busy} onKey={press} />
        </View>
      ) : null}
      {message !== "" || badTime || (solves !== null && locked) ? (
        <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-sm text-error">
          {message !== ""
            ? message
            : badTime
              ? "That isn\u2019t a valid time."
              : "Only organizers can change a DNS."}
        </Text>
      ) : null}
    </BottomSheet>
  );
}
