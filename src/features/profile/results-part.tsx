import { Pressable, ScrollView, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { ordinal } from "@/features/cubemeets/live/names";
import { Mark, markWords, SolveTile } from "@/features/cubemeets/live/standing-row";
import {
  attemptText,
  countedOf,
  droppedOf,
  resultText,
} from "@/features/cubemeets/round-results-api";
import { hasAverage } from "@/features/cubemeets/rounds-api";
import { openMeet } from "@/features/cubemeets/use-join";
import { lastDay } from "@/features/cubemeets/when-text";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import type { EventResults, FinishedMeet, ProfileRound } from "./times-api";

// The events the person has times in. Only the open one shows its name; many of them slide.
export function EventTiles({
  events,
  selected,
  onSelect,
}: {
  events: EventResults[];
  selected: string;
  onSelect: (code: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      className="-mx-5"
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 10 }}
    >
      {events.map(({ code, name }) => {
        const open = code === selected;
        return (
          <Pressable
            key={code}
            accessibilityRole="tab"
            accessibilityState={{ selected: open }}
            accessibilityLabel={name}
            onPress={() => onSelect(code)}
            className={
              "h-[46px] min-w-[46px] flex-row items-center justify-center gap-2 rounded-chip " +
              (open ? "bg-primary pl-[11px] pr-[13px]" : "bg-bone active:bg-line")
            }
          >
            <EventIcon
              code={code}
              size={24}
              color={open ? colors.onPrimary : colors.primary}
              hidden
            />
            {open ? (
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                textBreakStrategy="simple"
                className="type-heading-group px-0.5 text-on-primary"
              >
                {name}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function RoundResult({ round }: { round: ProfileRound }) {
  const { row, marks } = round;
  const averaged = hasAverage(round.format);
  const solves = countedOf(row);
  const dropped = droppedOf(row, round.format === "ao5");
  const averageMark = averaged ? marks.get("average") : undefined;
  const result = resultText(row, averaged);
  const spoken = [
    round.name,
    row.rank === null ? "" : ordinal(row.rank) + " place",
    row.rank === null && averaged ? "not all solves done" : result + markWords(averageMark),
    ...solves.map((item) => attemptText(item) + markWords(marks.get(item.attempt))),
  ];
  return (
    <View accessible accessibilityLabel={spoken.filter(Boolean).join(", ")} className="gap-2">
      <View className="flex-row items-center">
        <View className="w-[46px] pr-1">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            allowFontScaling={false}
            style={TABULAR}
            className="type-heading-group text-primary"
          >
            {row.rank === null ? "" : ordinal(row.rank)}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} className="type-body-name flex-1 text-ink">
          {round.name}
        </Text>
        <View className="flex-row items-center gap-1.5">
          {averageMark ? <Mark kind={averageMark} /> : null}
          <Text maxFontSizeMultiplier={1.5} style={TABULAR} className="type-time-result text-ink">
            {result}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-[5px] pl-[46px]">
        {solves.map((item) => (
          <SolveTile
            key={item.attempt}
            text={attemptText(item)}
            dropped={dropped.has(item.attempt)}
            mark={marks.get(item.attempt)}
            you={false}
          />
        ))}
        {/* Shorter rounds keep the same tiles, so they stand under each other. */}
        {Array.from({ length: Math.max(0, 5 - solves.length) }, (_, index) => (
          <View key={"none" + index} className="max-w-[60px] flex-1" />
        ))}
      </View>
    </View>
  );
}

// What the person did in one event of one Cubemeet. Its name opens it.
export function MeetResults({
  meet,
  finished,
  last,
}: {
  meet: EventResults["meets"][number];
  // The same Cubemeet with its dates.
  finished?: FinishedMeet;
  last: boolean;
}) {
  const day = finished ? lastDay(finished.dates) : null;
  return (
    <View className="px-5">
      <View className="pb-4 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[meet.name, day].filter(Boolean).join(", ")}
          accessibilityHint="Opens the Cubemeet"
          onPress={() => openMeet(meet.id)}
        >
          {({ pressed }) => (
            <View className="min-h-[46px] flex-row items-center gap-2">
              {pressed ? (
                <View className="absolute -left-3.5 -right-3.5 bottom-0 top-0 rounded-tile bg-tint" />
              ) : null}
              <Text numberOfLines={1} className="type-heading-group flex-1 text-primary">
                {meet.name}
              </Text>
              {day ? (
                <Text style={TABULAR} className="type-label-control text-muted">
                  {day}
                </Text>
              ) : null}
              <Icon name="next" size={17} color={colors.primary} />
            </View>
          )}
        </Pressable>
        <View className="gap-[18px]">
          {meet.rounds.map((round) => (
            <RoundResult key={round.id} round={round} />
          ))}
        </View>
      </View>
      {last ? null : <View className="h-px bg-line" />}
    </View>
  );
}
