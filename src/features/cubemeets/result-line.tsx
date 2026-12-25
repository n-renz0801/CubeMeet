import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { TABULAR } from "@/theme/tabular";

import { attemptText, formatTime, resultText, type ResultRow } from "./round-results-api";

// One person: rank, name and the result that decides the rank, big. Under them the attempts in equal
// columns, so they line up down the list and never wrap. `onPress` is set only for people who may
// enter times.
export function ResultLine({
  row,
  averaged,
  qualifying,
  onPress,
}: {
  row: ResultRow;
  // The format has an average; else the best single is the result.
  averaged: boolean;
  qualifying: boolean;
  onPress?: () => void;
}) {
  const result = resultText(row, averaged);
  const single = row.singleCs === null ? "" : formatTime(row.singleCs);
  const times = row.attempts.filter((item) => item.counted).map(attemptText);
  // With one attempt the big result already is that attempt.
  const columns = row.required > 1 && times.length > 0 ? Math.max(row.required, times.length) : 0;
  const spoken = [
    row.rank === null ? "Not ranked" : "Rank " + row.rank,
    row.name,
    times.length === 0 ? "no attempts yet" : "attempts " + times.join(", "),
    single === "" ? "" : "single " + single,
    averaged && row.averageKind !== null ? "average " + result : "",
    qualifying ? "qualifying" : "",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? spoken + ". Opens entry." : spoken}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-[68px] justify-center gap-1 border-t border-line px-4 py-3 active:bg-ink/5"
    >
      <View className="flex-row items-center gap-3">
        <View
          // The key draws it new when it turns green: Android drops the corners of a changed box.
          key={qualifying ? "in" : "out"}
          className={
            "h-8 w-8 items-center justify-center rounded-md" + (qualifying ? " bg-go" : "")
          }
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={TABULAR}
            className={
              "font-heading-extrabold text-base " + (qualifying ? "text-on-primary" : "text-ink")
            }
          >
            {row.rank ?? "\u2013"}
          </Text>
        </View>
        <Avatar name={row.name} path={row.avatarPath} size={40} />
        <View className="flex-1">
          <Text numberOfLines={2} className="font-body-medium text-base text-ink">
            {row.name}
          </Text>
          {times.length === 0 ? (
            <Text className="font-body text-sm text-muted">No attempts yet</Text>
          ) : averaged && single !== "" ? (
            <Text style={TABULAR} className="font-body text-sm text-muted">
              {"Best " + single}
            </Text>
          ) : null}
        </View>
        <Text
          maxFontSizeMultiplier={1.2}
          style={TABULAR}
          className={
            "font-heading-extrabold text-xl " + (result === "\u2013" ? "text-faint" : "text-ink")
          }
        >
          {result}
        </Text>
      </View>
      {columns > 0 ? (
        <View className="flex-row gap-2 pl-11">
          {Array.from({ length: columns }, (_, index) => (
            <Text
              key={index}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.2}
              style={TABULAR}
              className="flex-1 font-body text-sm text-muted"
            >
              {times[index] ?? "\u2013"}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}
