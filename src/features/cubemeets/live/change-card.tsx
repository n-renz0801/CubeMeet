import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";

import {
  confirmAdvancement,
  keepAdvancement,
  type AdvancementChange,
  type AdvancementRow,
} from "../advancement-api";
import type { ResultRow } from "../round-results-api";
import { inWords } from "../rounds-api";

import { firstNames, listNames, ordinal } from "./names";

// A result was fixed after the next round started, and someone else would go on now. The organizer
// keeps the next round as it is or swaps; swapping asks first when it deletes solves.
export function ChangeCard({
  roundId,
  nextName,
  changes,
  advancement,
  people,
  onChanged,
}: {
  roundId: string;
  nextName: string;
  changes: AdvancementChange[];
  advancement: AdvancementRow[];
  people: ResultRow[];
  // It was settled, or the page turned out to be out of date.
  onChanged: () => void;
}) {
  const [working, setWorking] = useState<"keep" | "swap" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const comesIn = changes.filter((item) => item.change === "in");
  const goesOut = changes.filter((item) => item.change === "out");
  const names = (list: AdvancementChange[]) =>
    firstNames(
      list.map((item) => people.find((row) => row.profileId === item.profileId)?.name ?? ""),
      people.map((row) => row.name),
    );
  const inNames = listNames(names(comesIn));
  const outNames = listNames(names(goesOut));
  const next = inWords(nextName);

  const only = comesIn.length === 1 ? comesIn[0] : null;
  const place = people.find((row) => row.profileId === only?.profileId)?.rank ?? null;
  const title =
    place === null ? inNames + " would go on now" : inNames + " is now " + ordinal(place);
  const line =
    goesOut.length > 0
      ? outNames + (goesOut.length === 1 ? " is in " : " are in ") + next
      : inNames + (comesIn.length === 1 ? " isn\u2019t in " : " aren\u2019t in ") + next;
  const verb = goesOut.length > 0 ? "Swap" : "Add";

  const losing = goesOut.filter((item) => item.nextSolves > 0);
  const lost = losing.reduce((sum, item) => sum + item.nextSolves, 0);

  function swap() {
    const out = new Set(goesOut.map((item) => item.profileId));
    const stay = advancement
      .filter((item) => item.inNext && !out.has(item.profileId))
      .map((item) => item.profileId);
    return confirmAdvancement(roundId, [...stay, ...comesIn.map((item) => item.profileId)]);
  }

  const ask = useConfirmAction<true>(async () => {
    const result = await swap();
    if (!result.ok && result.stale) onChanged();
    return result;
  }, onChanged);

  async function run(kind: "keep" | "swap") {
    setMessage(null);
    setWorking(kind);
    const result = await (kind === "keep" ? keepAdvancement(roundId) : swap());
    setWorking(null);
    if (result.ok) feel.done();
    else setMessage(result.message);
    if (result.ok || result.stale) onChanged();
  }

  return (
    <View className="px-3 pb-3 pt-2">
      <View className="gap-3.5 rounded-card bg-tint p-4">
        <View className="flex-row gap-2.5">
          <View className="w-[13px] pl-0.5 pt-1.5">
            <View className="h-[11px] w-[11px] rounded-[3.5px] bg-live" />
          </View>
          <View accessibilityLiveRegion="polite" className="flex-1">
            <Text className="type-body-name text-ink">{title}</Text>
            <Text className="type-body-small text-muted">{line}</Text>
          </View>
        </View>
        {message ? <Note kind="problem" text={message} /> : null}
        <View className="flex-row gap-2">
          <Button
            label="Keep"
            variant="secondary"
            grow
            loading={working === "keep"}
            disabled={working === "swap"}
            onPress={() => void run("keep")}
          />
          <Button
            label={verb}
            small
            grow
            loading={working === "swap"}
            disabled={working === "keep"}
            onPress={() => (lost > 0 ? ask.ask(true) : void run("swap"))}
          />
        </View>
      </View>
      <ConfirmDialog
        {...ask.dialog}
        title={"Swap " + outNames + " for " + inNames + "?"}
        message={
          "This deletes " +
          listNames(names(losing)) +
          "\u2019s " +
          (lost === 1 ? "1 solve" : lost + " solves") +
          " in " +
          next +
          "."
        }
        confirmLabel="Swap"
      />
    </View>
  );
}
