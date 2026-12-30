import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { useSession } from "@/features/auth/auth-provider";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { useRoundLive } from "@/features/cubemeets/round-live";
import {
  attemptText,
  countedOf,
  fetchRoundRecords,
  fetchRoundResults,
  resultText,
  type RecordMark,
  type RecordMarks,
  type ResultRow,
} from "@/features/cubemeets/round-results-api";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";
import { webFit } from "@/theme/web-fit";

import type { MyRound } from "./home-api";

type Round = { rows: ResultRow[]; marks: Map<string, RecordMarks> };

// The mark at the corner of a time: "PR", or a crown for a community record.
function CornerMark({ kind }: { kind: RecordMark }) {
  return (
    <View className="absolute -right-[5px] -top-1.5 h-4 w-[23px] items-center justify-center rounded-mark bg-line">
      {kind === "community" ? (
        <Icon name="crown" size={13} color={colors.primary} />
      ) : (
        <Text allowFontScaling={false} className="type-label-mark text-primary">
          PR
        </Text>
      )}
    </View>
  );
}

function Tile({
  text,
  state,
  mark,
  count,
}: {
  text: string;
  state: "in" | "next" | "later";
  mark?: RecordMark;
  // How many stand side by side.
  count: number;
}) {
  const { width } = useWindowDimensions();
  return (
    <View
      className={
        "h-[54px] flex-1 items-center justify-center rounded-[15px] " +
        (state === "in"
          ? "bg-card"
          : state === "next"
            ? "border-[1.5px] border-line bg-on-primary/10"
            : "bg-on-primary/[0.07]")
      }
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.15}
        style={{ ...TABULAR, ...webFit(text, 17, (width - 34) / count - 10) }}
        className={
          "type-heading-group px-0.5 " +
          (state === "in"
            ? "text-ink"
            : state === "next"
              ? "text-on-primary"
              : "text-on-primary/50")
        }
      >
        {text}
      </Text>
      {mark ? <CornerMark kind={mark} /> : null}
    </View>
  );
}

// Your round on the stage: your times so far, the button, and who leads. New times arrive by
// themselves.
export function MySolves({
  cubemeetId,
  round,
  button,
  onStandings,
}: {
  cubemeetId: string;
  round: MyRound;
  // Between the times and the leader.
  button: React.ReactNode;
  onStandings: () => void;
}) {
  const { session } = useSession();
  const myId = session?.user.id;
  const [data, setData] = useState<Round | null>(null);

  const load = useCallback(async () => {
    const [results, marks] = await Promise.all([
      fetchRoundResults(round.id),
      fetchRoundRecords(round.id),
    ]);
    if (results.ok) setData({ rows: results.rows, marks });
  }, [round.id]);
  // `round` is new after every read of Home, so the times are read again with it.
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load, round]);
  useRoundLive(cubemeetId, round.id, load);

  const mine = data?.rows.find((row) => row.profileId === myId);
  const marks = myId ? data?.marks.get(myId) : undefined;
  const times = new Map((mine ? countedOf(mine) : []).map((item) => [item.attempt, item]));
  const numbers = Array.from({ length: round.required }, (_, index) => index + 1);
  const next = numbers.find((number) => !times.has(number));
  const leader = data?.rows.find((row) => row.rank === 1);
  const spoken = numbers
    .map((number) => {
      const time = times.get(number);
      return "Solve " + number + ": " + (time ? attemptText(time) : "not in yet");
    })
    .join(", ");

  return (
    <View className="px-5 pt-6">
      <View className="flex-row items-center gap-2.5">
        <EventIcon code={round.event} size={23} color={colors.onPrimary} hidden />
        <Text maxFontSizeMultiplier={1.3} className="type-button-main shrink text-on-primary">
          {round.eventName + " " + round.round}
        </Text>
      </View>
      <View
        accessible={data !== null}
        accessibilityLabel={spoken}
        className="flex-row gap-1.5 pb-3.5 pt-3.5"
      >
        {numbers.map((number) => {
          const time = times.get(number);
          return (
            <Tile
              key={number}
              text={time ? attemptText(time) : String(number)}
              state={time ? "in" : data !== null && number === next ? "next" : "later"}
              mark={time ? marks?.get(number) : undefined}
              count={numbers.length}
            />
          );
        })}
      </View>
      {button}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the standings"
        onPress={onStandings}
        className="min-h-[44px] flex-row items-center gap-2 pb-2 pt-2 active:opacity-70"
      >
        <Text style={TABULAR} className="type-body-small flex-1 text-on-stage">
          {leader ? (
            <>
              {leader.profileId === myId ? "You lead with " : leader.name + " leads with "}
              <Text className="type-label-control text-on-primary">{resultText(leader)}</Text>
            </>
          ) : (
            "See the standings"
          )}
        </Text>
        <Icon name="next" size={17} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}
