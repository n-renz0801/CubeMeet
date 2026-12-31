import { useEffect, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { IconName } from "@/components/ui/icon";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";

import { firstNames } from "../live/names";
import { removeParticipantEvent } from "../remove-participant-api";
import { removeRoundEntry, resetPersonSolves } from "../round-entries-api";
import { inWords } from "../rounds-api";
import { fetchEntryScrambles, giveRedo, type EntryScrambles } from "../scrambles-api";
import { countSolvesOf, solvesLost } from "../solve-counts";
import {
  csToTyped,
  deleteSolve,
  fetchSolves,
  saveSolve,
  textToCs,
  typedTime,
  typeKey,
  type Solve,
  type SolveKind,
  type SolveResult,
} from "../solves-api";

import { AttemptsRow, nextEmpty, solveText } from "./attempts-row";
import { ScrambleCard } from "./scramble-card";
import { SolveTimer } from "./solve-timer";
import { TimePad } from "./time-pad";

const KINDS: SolveKind[] = ["time", "dnf", "dns"];

// Something that asks before it runs.
type Question = {
  title: string;
  message: string;
  confirm: string;
  tone: "danger" | "primary";
  run: () => Promise<SolveResult>;
  // After it worked.
  done: () => void;
};

// Typed so far, but not finished ("1:", "0.0"): not a time yet, and not a mistake either.
const unfinished = (time: string) => /[.:]$/.test(time) || /^[0.:]*$/.test(time);

// One person's attempts in a round: the scramble of the next one with the timer, or the number pad.
// Saving goes on to the next attempt without a time and closes the sheet when there is none.
export function EntrySheet({
  cubemeetId,
  roundId,
  roundName,
  eventCode,
  eventName,
  first,
  removable,
  profileId,
  name,
  required,
  organizer,
  onClose,
  onChanged,
}: {
  cubemeetId: string;
  roundId: string;
  roundName: string;
  eventCode: string;
  eventName: string;
  // Round 1 has everyone in the event, so out of it is out of the event.
  first: boolean;
  // Whether the organizer looking may take this person out.
  removable: boolean;
  profileId: string;
  name: string;
  required: number;
  // Organizers also get DNS and the three dots.
  organizer: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [solves, setSolves] = useState<Solve[] | null>(null);
  const [scrambles, setScrambles] = useState<EntryScrambles | null>(null);
  // How often the scrambles were asked for again, and the last of those that was answered.
  const [asked, setAsked] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [cardHeight, setCardHeight] = useState(250);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(1);
  const [typing, setTyping] = useState(false);
  const [timing, setTiming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Their solves by event, over all rounds. Null until read.
  const [counts, setCounts] = useState<Map<string, number> | null>(null);
  const [kind, setKind] = useState<SolveKind>("time");
  // The keys as pressed; `time` below is what they stand for.
  const [typed, setTyped] = useState("");
  const [plus2, setPlus2] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadScrambles = () => setAsked((times) => times + 1);

  // Opens one attempt on its scramble.
  function pick(attempt: number) {
    setSelected(attempt);
    setTyping(false);
    setMessage("");
  }

  useEffect(() => {
    // A second try starts by clearing `failed`.
    if (failed) return;
    let active = true;
    void Promise.all([
      fetchSolves(roundId, profileId),
      fetchEntryScrambles(roundId, profileId, organizer),
    ]).then(([list, found]) => {
      if (!active) return;
      if (list === null) {
        setFailed(true);
        return;
      }
      setSelected(nextEmpty(required, list) ?? 1);
      setScrambles(found);
      setSolves(list);
    });
    return () => {
      active = false;
    };
  }, [roundId, profileId, required, organizer, failed]);

  // The scramble of the next attempt only comes once the one before it has a time, so they are read
  // again after each save. The ones already here stay if that fails.
  useEffect(() => {
    if (asked === 0) return;
    let active = true;
    void fetchEntryScrambles(roundId, profileId, organizer).then((found) => {
      if (!active) return;
      setScrambles((old) => (found.failed && old ? { ...old, failed: true } : found));
      setAnswered(asked);
    });
    return () => {
      active = false;
    };
  }, [roundId, profileId, organizer, asked]);

  const list = solves ?? [];
  const saved = list.find((item) => item.attempt === selected);
  // Only organizers change a DNS.
  const locked = !organizer && saved?.kind === "dns";
  const scramble = scrambles?.byAttempt.get(selected);
  const time = typedTime(typed);
  const cs = kind === "time" ? textToCs(time) : null;
  const canSave = !busy && (kind !== "time" || cs !== null);
  const invalid = typed !== "" && cs === null && !unfinished(time);

  // Opens the number pad on what is saved.
  function openPad() {
    setKind(saved?.kind ?? "time");
    setTyped(saved && saved.cs !== null ? csToTyped(saved.cs) : "");
    setPlus2(saved?.plus2 ?? false);
    setMessage("");
    setTyping(true);
  }

  function keep(solve: Solve): Solve[] {
    const next = [...list.filter((item) => item.attempt !== solve.attempt), solve];
    setSolves(next);
    return next;
  }

  function moveOn(solve: Solve) {
    const empty = nextEmpty(required, keep(solve));
    if (empty === null) onClose();
    else pick(empty);
  }

  // The page behind it is read again after a change, and when it turned out to be out of date.
  function send(solve: Solve): Promise<SolveResult> {
    return saveSolve(roundId, profileId, solve).then((result) => {
      if (result.ok || result.stale) onChanged();
      if (result.ok) loadScrambles();
      return result;
    });
  }

  function save() {
    if (!canSave) return;
    const solve: Solve = { attempt: selected, kind, cs, plus2: kind === "time" && plus2 };
    setBusy(true);
    setMessage("");
    void send(solve).then((result) => {
      setBusy(false);
      // Light: many times are typed after each other.
      if (result.ok) {
        feel.tick();
        moveOn(solve);
      } else setMessage(result.message);
    });
  }

  const question = useConfirmAction<Question>(
    (target) =>
      target.run().then((result) => {
        if (result.ok || result.stale) onChanged();
        return result;
      }),
    (target) => target.done(),
  );

  function askDelete(solve: Solve) {
    question.ask({
      title: solve.kind === "time" ? "Delete " + solveText(solve) + "?" : "Delete this result?",
      message: "Attempt " + solve.attempt + " will be empty.",
      confirm: "Delete",
      tone: "danger",
      run: () => deleteSolve(roundId, profileId, solve.attempt),
      done: () => {
        const rest = list.filter((item) => item.attempt !== solve.attempt);
        setSolves(rest);
        // The emptied one, or an empty one before it.
        pick(nextEmpty(required, rest) ?? solve.attempt);
      },
    });
  }

  // The three dots.
  const count = list.length;
  const those = count === 1 ? "the solve is deleted." : "the " + count + " solves are deleted.";
  const items: MenuItem[] = [];
  function add(icon: IconName, label: string, danger: boolean, target: Question) {
    const onPress = () => {
      setMenuOpen(false);
      question.ask(target);
    };
    items.push({ icon, label, danger, onPress });
  }
  if (!saved && scrambles?.hasSpare) {
    add("shuffle", "Redo scramble", false, {
      title: "Redo this scramble?",
      message:
        name + " gets the next spare one for attempt " + selected + ". This can\u2019t be undone.",
      confirm: "Redo",
      tone: "primary",
      run: () => giveRedo(roundId, profileId, selected),
      done: () => {
        pick(selected);
        loadScrambles();
      },
    });
  }
  if (count > 0) {
    add("reset", "Reset solves", true, {
      title: count === 1 ? "Reset 1 solve?" : "Reset " + count + " solves?",
      message: (count === 1 ? "It is" : "They are") + " deleted. " + name + " stays in the round.",
      confirm: "Reset",
      tone: "danger",
      run: () => resetPersonSolves(roundId, profileId),
      done: () => {
        setSolves([]);
        pick(1);
      },
    });
  }
  const leaves = firstNames([name], [name])[0] + " leaves ";
  if (removable && first) {
    const lost = solvesLost(counts, [eventCode], "there");
    add("minus", "Remove from " + eventName, true, {
      title: "Remove " + name + "?",
      message: leaves + eventName + "." + (lost === null ? "" : " " + lost),
      confirm: "Remove",
      tone: "danger",
      run: () => removeParticipantEvent(cubemeetId, profileId, eventCode),
      done: onClose,
    });
  } else if (removable) {
    add("minus", "Remove from round", true, {
      title: "Remove " + name + "?",
      message: leaves + inWords(roundName) + (count === 0 ? "." : " and " + those),
      confirm: "Remove",
      tone: "danger",
      run: () => removeRoundEntry(roundId, profileId),
      done: onClose,
    });
  }

  function openMenu() {
    if (busy) return;
    setMenuOpen(true);
    if (!first || !removable) return;
    // Later rounds go too, so they are counted as well, again each time.
    setCounts(null);
    void countSolvesOf(cubemeetId, profileId).then(setCounts);
  }

  let footer = null;
  if (solves !== null && locked) {
    footer = <Note icon="info" text="Only organizers can change a DNS." />;
  } else if (solves !== null) {
    footer = (
      <View className="gap-3">
        {message !== "" ? <Note kind="problem" text={message} /> : null}
        <View className="flex-row gap-2">
          {typing ? (
            <>
              {saved ? (
                <RoundButton
                  icon="trash"
                  kind="danger"
                  size={56}
                  label={"Delete the time of attempt " + selected}
                  disabled={busy}
                  onPress={() => askDelete(saved)}
                />
              ) : null}
              <RoundButton
                icon={saved ? "shuffle" : "watch"}
                size={56}
                label={saved ? "Scramble" : "Scramble and timer"}
                disabled={busy}
                onPress={() => pick(selected)}
              />
              <Button grow label="Save" loading={busy} disabled={!canSave} onPress={save} />
            </>
          ) : saved ? (
            <>
              <RoundButton
                icon="watch"
                size={56}
                label="Solve again"
                onPress={() => setTiming(true)}
              />
              <Button grow label="Edit time" onPress={openPad} />
            </>
          ) : (
            <>
              <RoundButton icon="keypad" size={56} label="Type a time" onPress={openPad} />
              <Button grow label="Start inspection" icon="watch" onPress={() => setTiming(true)} />
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <Sheet
      visible
      tall
      title={name}
      onClose={() => {
        if (!busy) onClose();
      }}
      action={
        organizer && solves !== null && items.length > 0
          ? {
              icon: "more",
              label: "More for organizers",
              open: menuOpen,
              onPress: openMenu,
            }
          : undefined
      }
      menu={
        menuOpen ? { content: <Menu items={items} />, onClose: () => setMenuOpen(false) } : null
      }
      footer={footer}
    >
      {solves === null ? (
        failed ? (
          <ErrorBlock title={"Couldn\u2019t load the times"} onRetry={() => setFailed(false)} />
        ) : (
          <LoadingRows label="Loading times" rows={4} />
        )
      ) : (
        <Arrive style={{ gap: 16 }}>
          <AttemptsRow
            count={required}
            solves={list}
            selected={selected}
            disabled={busy}
            onSelect={pick}
          />
          {typing ? (
            <Arrive key="typing" always style={{ gap: 16 }}>
              <SegmentedControl
                options={(organizer ? KINDS : KINDS.slice(0, 2)).map((key) => ({
                  key,
                  label: key === "time" ? "Time" : key.toUpperCase(),
                }))}
                value={kind}
                disabled={busy}
                onChange={setKind}
              />
              {kind === "time" ? (
                <TimePad
                  attempt={selected}
                  time={typed === "" ? "" : time}
                  invalid={invalid}
                  plus2={plus2}
                  disabled={busy}
                  onKey={(key) => {
                    setMessage("");
                    setTyped((value) => typeKey(value, key));
                  }}
                  onClear={() => setTyped("")}
                  onPlus2={() => setPlus2((value) => !value)}
                />
              ) : null}
            </Arrive>
          ) : (
            <Arrive key={selected} always>
              <ScrambleCard
                eventCode={eventCode}
                scramble={scramble}
                loading={answered < asked}
                failed={scrambles?.failed === true}
                height={cardHeight}
                onHeight={setCardHeight}
                onRetry={loadScrambles}
              />
            </Arrive>
          )}
        </Arrive>
      )}
      <Presence>
        {timing ? (
          <SolveTimer
            name={name}
            attempt={selected}
            last={count + (saved ? 0 : 1) >= required}
            onSave={send}
            onNext={(solve) => {
              setTiming(false);
              moveOn(solve);
            }}
            onClose={(solve) => {
              setTiming(false);
              if (solve) keep(solve);
            }}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...question.dialog}
        title={question.target?.title ?? ""}
        message={question.target?.message}
        confirmLabel={question.target?.confirm ?? ""}
        tone={question.target?.tone}
      />
    </Sheet>
  );
}
