import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { fetchRoundResults, formatTime, type ResultRow } from "./round-results-api";

// Plain color strings (icons need them): the `primary` token and the muted chevron gray.
const PRIMARY = "#2457F5";
const QUIET_TEXT = "#475066";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; rows: ResultRow[] };

// The result that decided the rank: the average or mean when the format has one, else the best
// single.
function resultText(row: ResultRow): string {
  if (row.averageKind === "dnf") return "DNF";
  if (row.averageKind === "time" && row.averageCs !== null) return formatTime(row.averageCs);
  if (row.singleCs !== null) return formatTime(row.singleCs);
  return "DNF";
}

// The event podium (Phase 8 slice 8c, PRD 7.4): the people ranked 1 to 3 in the LAST round of an
// ended event. Ties share a rank (1, 2, 2, 4), so a tie can show more than three people. Nobody
// without a rank is listed. The rounds of an ended event are locked, so one read is enough; the
// caller keys this card by the round id.
export function PodiumCard({ roundId, onOpenRound }: { roundId: string; onOpenRound: () => void }) {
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

  let content: ReactNode;
  if (state.kind === "loading") {
    content = (
      <Text accessibilityLiveRegion="polite" className="px-4 py-4 font-body text-gray-600">
        {"Loading the podium\u2026"}
      </Text>
    );
  } else if (state.kind === "error") {
    content = (
      <Text className="px-4 py-4 font-body text-gray-600">
        Couldn{"\u2019"}t load the podium. Open the final round to see the results.
      </Text>
    );
  } else if (state.rows.length === 0) {
    content = (
      <Text className="px-4 py-4 font-body text-gray-600">No results in the final round.</Text>
    );
  } else {
    content = state.rows.map((row, index) => {
      const result = resultText(row);
      const kind = row.averageKind !== null ? "Average" : "Best single";
      return (
        <View
          key={row.profileId}
          accessible
          accessibilityLabel={
            "Rank " + row.rank + ", " + row.name + ", " + kind.toLowerCase() + " " + result
          }
          className={
            "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
            (index === 0 ? "" : " border-t border-ink/[0.08]")
          }
        >
          <Text className="w-6 text-center font-heading-extrabold text-base text-primary">
            {row.rank}
          </Text>
          <Avatar name={row.name} path={row.avatarPath} size={40} />
          <Text numberOfLines={1} className="flex-1 font-body-medium text-base text-ink">
            {row.name}
          </Text>
          <View className="items-end">
            <Text className="font-heading-extrabold text-base text-ink">{result}</Text>
            <Text className="font-body text-sm text-gray-600">{kind}</Text>
          </View>
        </View>
      );
    });
  }

  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Ionicons name="trophy" size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          Podium
        </Text>
      </View>
      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {content}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Full results of the final round"
          onPress={onOpenRound}
          className="min-h-[52px] flex-row items-center justify-between border-t border-ink/[0.08] px-4 active:opacity-80"
        >
          <Text className="font-body-medium text-base text-ink">Full results</Text>
          <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
        </Pressable>
      </View>
    </View>
  );
}
