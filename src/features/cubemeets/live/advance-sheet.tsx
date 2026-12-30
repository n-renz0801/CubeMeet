import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { startNextRound, type AdvancementRow } from "../advancement-api";
import { countedOf, isDone, resultText, type ResultRow } from "../round-results-api";
import { hasAverage, inWords, type Round } from "../rounds-api";

import { listNames, ordinal } from "./names";

// Who shares the last place, when that made one place more. Empty without a tie at the cut.
function tiedAtCut(round: Round, people: ResultRow[], rows: AdvancementRow[]): ResultRow[] {
  if (round.rule.method !== "top_n") return [];
  const goingOn = people.filter((person) =>
    rows.some((row) => row.profileId === person.profileId && row.qualifies),
  );
  if (goingOn.length <= (round.rule.value ?? 0)) return [];
  const last = goingOn[goingOn.length - 1].rank;
  return goingOn.filter((person) => person.rank === last);
}

// Who is in the next round, ticked by the rule. The number of places is fixed, so taking someone out
// asks for someone else; when everyone goes on, fewer is fine. The button ends this round and starts
// the next one. Someone who was undone before may have shown the first scramble: then it asks.
export function AdvanceSheet({
  round,
  nextName,
  people,
  rows,
  askScramble,
  replaceScramble,
  onClose,
  onStarted,
  onStale,
}: {
  // The round that ends.
  round: Round;
  nextName: string;
  people: ResultRow[];
  rows: AdvancementRow[];
  askScramble: boolean;
  // Puts another first scramble in the next round. Returns what went wrong, or null.
  replaceScramble: () => Promise<string | null>;
  onClose: () => void;
  // It runs, also when someone else was faster.
  onStarted: () => void;
  onStale: () => void;
}) {
  // Only the taps are kept, so a new result still changes the rest of the list.
  const [taps, setTaps] = useState(new Map<string, boolean>());
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState<"keep" | "new" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const byId = new Map(rows.map((row) => [row.profileId, row]));
  const ticked = (id: string) => taps.get(id) ?? byId.get(id)?.suggested ?? false;
  const picked = people.filter((person) => ticked(person.profileId));
  const places = rows.filter((row) => row.qualifies).length;
  const everyone = round.rule.method === "all";
  const full = picked.length >= places;
  const ready =
    picked.length > 0 && (everyone ? picked.length <= places : picked.length === places);

  const averaged = hasAverage(round.format);
  const unfinished = people.filter((person) => !isDone(person));
  const tied = tiedAtCut(round, people, rows);
  const where = " in " + inWords(nextName);
  const title =
    (everyone || picked.length === places
      ? String(picked.length)
      : picked.length + " of " + places) + where;

  async function start(scramble: "keep" | "new") {
    setMessage(null);
    setWorking(scramble);
    if (scramble === "new") {
      const problem = await replaceScramble();
      if (problem !== null) {
        setWorking(null);
        setAsking(false);
        setMessage(problem);
        return;
      }
    }
    const result = await startNextRound(
      round.id,
      picked.map((person) => person.profileId),
      everyone
        ? rows.filter((row) => row.qualifies && !ticked(row.profileId)).map((row) => row.profileId)
        : [],
    );
    setWorking(null);
    setAsking(false);
    if (result.ok || result.startedByOther) {
      feel.done();
      onStarted();
      return;
    }
    setMessage(result.message);
    if (result.stale) {
      setTaps(new Map());
      onStale();
    }
  }

  return (
    <Sheet
      visible
      title={title}
      onClose={() => (working === null ? onClose() : undefined)}
      footer={
        <View className="gap-3">
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(255, 255, 255, 0)", colors.card]}
            style={{ position: "absolute", left: 0, right: 0, top: -48, height: 32 }}
          />
          {message ? <Note kind="problem" text={message} /> : null}
          <Button
            label={"Start " + nextName}
            disabled={!ready}
            loading={working !== null && !asking}
            onPress={() => (askScramble ? setAsking(true) : void start("keep"))}
          />
        </View>
      }
    >
      <View className="pb-6">
        {unfinished.length > 0 ? (
          <View className="mb-3">
            <Note
              icon="watch"
              text={
                listNames(unfinished.map((person) => person.name)) +
                (unfinished.length === 1 ? " hasn\u2019t finished" : " haven\u2019t finished")
              }
            />
          </View>
        ) : null}
        {tied.length > 1 ? (
          <View className="mb-3">
            <Note
              text={
                listNames(tied.map((person) => person.name)) +
                " tied for " +
                ordinal(tied[0].rank ?? 0)
              }
            />
          </View>
        ) : null}
        {people.length === 0 ? (
          <Text className="type-body-regular py-6 text-center text-muted">
            No one is in this round.
          </Text>
        ) : null}
        {people.map((person, index) => {
          const on = ticked(person.profileId);
          const solves = countedOf(person).length;
          const text = isDone(person)
            ? resultText(person, averaged)
            : solves + " of " + person.required;
          // All places are taken: take someone out first.
          const closed = !on && full;
          return (
            <Pressable
              key={person.profileId}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: closed || working !== null }}
              accessibilityLabel={[
                person.name,
                person.rank === null ? "" : "place " + person.rank,
                text,
              ]
                .filter(Boolean)
                .join(", ")}
              disabled={closed || working !== null}
              onPress={() => {
                feel.tick();
                setTaps((old) => new Map(old).set(person.profileId, !on));
              }}
              className="-mx-2 min-h-[56px] flex-row items-center rounded-chip px-2 active:bg-tint"
            >
              <View
                key={on ? "on" : closed ? "closed" : "off"}
                className={
                  "mr-3.5 h-[26px] w-[26px] items-center justify-center rounded-mark " +
                  (on ? "bg-primary" : closed ? "bg-bone" : "border-2 border-off")
                }
              >
                {on ? <Icon name="check" size={18} color={colors.onPrimary} /> : null}
              </View>
              <Text
                allowFontScaling={false}
                style={TABULAR}
                className="type-number-rank w-[30px] text-primary"
              >
                {person.rank ?? ""}
              </Text>
              <Text
                numberOfLines={1}
                className={"type-body-name flex-1 " + (on ? "text-ink" : "text-muted")}
              >
                {person.name}
              </Text>
              <Text
                maxFontSizeMultiplier={1.5}
                style={TABULAR}
                className={
                  "pl-3 " +
                  (isDone(person) ? "type-time-result " : "type-body-input ") +
                  (on && isDone(person) ? "text-ink" : "text-muted")
                }
              >
                {text}
              </Text>
              {index < people.length - 1 ? (
                <View className="absolute bottom-0 left-12 right-2 h-px bg-bone" />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <ScrambleQuestion
        visible={asking}
        working={working}
        onKeep={() => void start("keep")}
        onNew={() => void start("new")}
        onClose={() => setAsking(false)}
      />
    </Sheet>
  );
}

// 4.16: a start was undone, so someone may have seen the first scramble.
export function ScrambleQuestion({
  visible,
  working,
  onKeep,
  onNew,
  onClose,
}: {
  visible: boolean;
  working: "keep" | "new" | null;
  onKeep: () => void;
  onNew: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      visible={visible}
      tone="primary"
      title="New first scramble?"
      message="Someone may have seen the old one. A spare takes its place."
      cancelLabel="Keep old"
      confirmLabel="Use new"
      phase={working === null ? "ready" : "working"}
      onCancel={onKeep}
      onDismiss={onClose}
      onConfirm={onNew}
    />
  );
}
