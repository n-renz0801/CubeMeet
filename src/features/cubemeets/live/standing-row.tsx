import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";
import { webFit } from "@/theme/web-fit";

import {
  attemptText,
  countedOf,
  droppedOf,
  resultText,
  type RecordMark,
  type RecordMarks,
  type ResultRow,
} from "../round-results-api";

const YOU_SHADOW = {
  boxShadow: "0px 1px 2px rgba(10, 26, 92, 0.10), 0px 14px 34px rgba(10, 26, 92, 0.24)",
};

// "PR" for a personal best, a crown for a community record. Never the letters "CR".
export function Mark({ kind }: { kind: RecordMark }) {
  const crown = kind === "community";
  return (
    <View
      className={
        "h-4 w-[22px] items-center justify-center rounded-mark " +
        (crown ? "bg-primary" : "bg-line")
      }
      // On the blue row a crown needs an edge.
      style={crown ? { boxShadow: "0px 0px 0px 1px " + colors.tintLight } : undefined}
    >
      {crown ? (
        <Icon name="crown" size={13} color={colors.onPrimary} />
      ) : (
        <Text allowFontScaling={false} className="type-label-mark text-primary">
          PR
        </Text>
      )}
    </View>
  );
}

export function markWords(mark: RecordMark | undefined): string {
  if (!mark) return "";
  return mark === "community" ? ", community record" : ", personal best";
}

export function SolveTile({
  text,
  dropped,
  mark,
  you,
}: {
  text: string;
  dropped: boolean;
  mark?: RecordMark;
  you: boolean;
}) {
  const { width } = useWindowDimensions();
  const tone = you
    ? mark
      ? "text-on-primary"
      : "text-on-stage"
    : mark
      ? "text-ink"
      : dropped
        ? "text-faint"
        : "text-neutral";
  const room = Math.min(60, (width - 106) / 5) - (dropped ? 3 : 0);
  return (
    <View className="max-w-[60px] flex-1">
      <View
        className={
          "h-[30px] items-center justify-center rounded-solve " +
          (dropped
            ? "border-[1.5px] " + (you ? "border-on-primary/50" : "border-line")
            : you
              ? "bg-on-primary/15"
              : "bg-tint")
        }
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={1.2}
          style={{ ...TABULAR, ...webFit(text, 14, room) }}
          className={(mark ? "type-number-solve-record " : "type-number-solve ") + tone}
        >
          {text}
        </Text>
      </View>
      {mark ? (
        <View className="absolute -right-[5px] -top-2">
          <Mark kind={mark} />
        </View>
      ) : null}
    </View>
  );
}

// One person of a round: place, name, result, and their solves below. Your own row is blue. A tap
// opens the times, when the person looking may enter them.
export function StandingRow({
  row,
  you,
  started,
  averaged,
  dropsTwo,
  marks,
  docked = false,
  onPress,
}: {
  row: ResultRow;
  you: boolean;
  // Before the start there are only names, and your own row is like the others.
  started: boolean;
  averaged: boolean;
  // An average of 5: the best and the worst do not count.
  dropsTwo: boolean;
  marks?: RecordMarks;
  // It floats over the list.
  docked?: boolean;
  onPress?: () => void;
}) {
  const blue = you && started;
  const solves = started ? countedOf(row) : [];
  const done = solves.length >= row.required;
  const dropped = droppedOf(row, dropsTwo);
  const averageMark = done && averaged ? marks?.get("average") : undefined;
  const result = done ? resultText(row, averaged) : solves.length + " of " + row.required;
  const waiting = started && !you && solves.length === 0;
  const name = you ? "You" : row.name;

  const spoken = [
    started && row.rank !== null ? "Place " + row.rank : "",
    name,
    !started
      ? ""
      : done
        ? result + markWords(averageMark)
        : solves.length === 0
          ? "no times yet"
          : result + " solves done",
    ...solves.map((item) => attemptText(item) + markWords(marks?.get(item.attempt))),
  ];

  const height = solves.length > 0 ? (blue ? "py-3.5" : "py-2.5") : "min-h-[62px] py-2";
  return (
    <View className="px-2">
      <Pressable
        accessible
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={spoken.filter(Boolean).join(", ")}
        accessibilityHint={onPress ? "Opens the times" : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={docked ? YOU_SHADOW : undefined}
        className={
          "flex-row items-center rounded-card px-3 " +
          height +
          (blue ? " bg-primary active:bg-primary-pressed" : " active:bg-bone")
        }
      >
        <View className="w-[25px]">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            allowFontScaling={false}
            style={TABULAR}
            className={"type-number-rank " + (blue ? "text-on-primary" : "text-primary")}
          >
            {started && row.rank !== null ? row.rank : ""}
          </Text>
        </View>
        <View className="flex-1 gap-2 pl-[5px]">
          <View className="flex-row items-center gap-3">
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.5}
              className={"type-body-name flex-1 " + (blue ? "text-on-primary" : "text-ink")}
            >
              {name}
            </Text>
            {!started || waiting ? null : (
              <View className="flex-row items-center gap-1.5">
                {averageMark ? <Mark kind={averageMark} /> : null}
                <Text
                  maxFontSizeMultiplier={1.5}
                  style={TABULAR}
                  className={
                    (done ? "type-time-result " : "type-body-input ") +
                    (blue ? "text-on-primary" : done ? "text-ink" : "text-muted")
                  }
                >
                  {result}
                </Text>
              </View>
            )}
          </View>
          {solves.length > 0 ? (
            <View className="flex-row gap-[5px]">
              {solves.map((item) => (
                <SolveTile
                  key={item.attempt}
                  text={attemptText(item)}
                  dropped={dropped.has(item.attempt)}
                  mark={marks?.get(item.attempt)}
                  you={blue}
                />
              ))}
              {/* The solves still to come keep their place, so the tiles stand under each other. */}
              {Array.from({ length: Math.max(0, 5 - solves.length) }, (_, index) => (
                <View key={"later" + index} className="max-w-[60px] flex-1" />
              ))}
            </View>
          ) : null}
        </View>
        {waiting && onPress ? (
          <View className="ml-3 h-11 w-11 items-center justify-center rounded-full bg-bone">
            <Icon name="watch" size={22} color={colors.primary} />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

// The line in the list under the last place that goes on.
export function CutLine({ text }: { text: string }) {
  return (
    <View
      accessible
      accessibilityLabel={text}
      className="h-[42px] flex-row items-center gap-3 px-5"
    >
      <View className="h-0.5 flex-1 rounded-full bg-picked" />
      <Text maxFontSizeMultiplier={1.4} className="type-button-small text-primary">
        {text}
      </Text>
      <View className="h-0.5 flex-1 rounded-full bg-picked" />
    </View>
  );
}
