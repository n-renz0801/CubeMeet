import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";

import { fetchRoundResults, formatTime, type ResultRow } from "./round-results-api";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; rows: ResultRow[] };

// The result that decided the rank: the average or mean when the format has one, else the best
// single.
function resultText(row: ResultRow): string {
  if (row.averageKind === "dnf") return "DNF";
  if (row.averageKind === "time" && row.averageCs !== null) return formatTime(row.averageCs);
  if (row.singleCs !== null) return formatTime(row.singleCs);
  return "DNF";
}

// The podium of an ended event (Phase 8 slice 8c, PRD 7.4), inside that event's card: the people
// ranked 1 to 3 in its LAST round. Ties share a rank (1, 2, 2, 4), so a tie can show more than
// three people. Nobody without a rank is listed. The rounds of an ended event are locked, so one
// read is enough; the caller keys this by the round id.
export function Podium({ roundId }: { roundId: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    void fetchRoundResults(roundId).then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? {
              kind: "ready",
              rows: result.rows.filter((row) => row.rank !== null && row.rank <= 3),
            }
          : { kind: "error" },
      );
    });
    return () => {
      active = false;
    };
  }, [roundId]);

  if (state.kind !== "ready" || state.rows.length === 0) {
    const line =
      state.kind === "loading"
        ? "Loading the podium\u2026"
        : state.kind === "error"
          ? "Couldn\u2019t load the podium. Open the final round to see the results."
          : "No results in the final round.";
    return (
      <Text
        accessibilityLiveRegion="polite"
        className="border-t border-ink/[0.08] px-4 py-3 font-body text-sm text-gray-600"
      >
        {line}
      </Text>
    );
  }

  return (
    <View className="border-t border-ink/[0.08] py-2">
      {state.rows.map((row) => {
        const result = resultText(row);
        const kind = row.averageKind !== null ? "Average" : "Best single";
        return (
          <View
            key={row.profileId}
            accessible
            accessibilityLabel={
              "Rank " + row.rank + ", " + row.name + ", " + kind.toLowerCase() + " " + result
            }
            className="min-h-[52px] flex-row items-center gap-3 px-4 py-1.5"
          >
            <Text className="w-6 text-center font-heading-extrabold text-base text-primary">
              {row.rank}
            </Text>
            <Avatar name={row.name} path={row.avatarPath} size={36} />
            <Text numberOfLines={1} className="flex-1 font-body-medium text-base text-ink">
              {row.name}
            </Text>
            <View className="items-end">
              <Text className="font-heading-extrabold text-base text-ink">{result}</Text>
              <Text className="font-body text-sm text-gray-600">{kind}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
