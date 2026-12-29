import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { resultText, type ResultRow } from "../round-results-api";

const PIECE = 34;
const GAP = 4;

type Sticker = {
  left: number;
  top: number;
  size: number;
  turn: number;
  // How far out of focus it is.
  blur: number;
  opacity: number;
};

const STICKERS: Sticker[] = [
  { left: -22, top: 14, size: 60, turn: 24, blur: 18, opacity: 0.4 },
  { left: 272, top: 54, size: 68, turn: -28, blur: 22, opacity: 0.34 },
  { left: 20, top: 160, size: 30, turn: 40, blur: 8, opacity: 0.4 },
  { left: 47, top: 83, size: 18, turn: 32, blur: 3, opacity: 0.8 },
  { left: 244, top: 38, size: 17, turn: -24, blur: 2, opacity: 0.85 },
  { left: 274, top: 176, size: 17, turn: 18, blur: 4, opacity: 0.5 },
  { left: 84, top: 30, size: 10, turn: 20, blur: 0, opacity: 0.95 },
  { left: 215, top: 19, size: 9, turn: -32, blur: 0, opacity: 0.9 },
  { left: 258, top: 124, size: 10, turn: 26, blur: 0, opacity: 0.9 },
  { left: 20, top: 100, size: 8, turn: -30, blur: 0, opacity: 0.8 },
];

// Loose stickers in the air. Real blur is not there on every phone, so a soft one is a few faint
// squares inside each other.
function Confetti() {
  return (
    <View
      pointerEvents="none"
      className="absolute w-[318px] self-center"
      style={{ top: -24, height: 220 }}
    >
      {STICKERS.map(({ left, top, size, turn, blur, opacity }) => {
        const layers = blur === 0 ? 1 : 6;
        return Array.from({ length: layers }, (_, index) => {
          const grow = layers === 1 ? 0 : blur * (1 - (2 * index) / (layers - 1));
          const side = size + grow;
          return (
            <View
              key={left + "-" + index}
              style={{
                position: "absolute",
                left: left - grow / 2,
                top: top - grow / 2,
                width: side,
                height: side * 0.72,
                borderRadius: 2 + side * 0.12,
                backgroundColor: colors.tintLight,
                opacity: layers === 1 ? opacity : 1 - Math.pow(1 - opacity, 1 / layers),
                transform: [{ rotate: turn + "deg" }, { skewX: "-14deg" }],
              }}
            />
          );
        });
      })}
    </View>
  );
}

// The steps are layers of a cube: three for the winner, two for second, one for third.
function Steps({ rank }: { rank: number }) {
  const layers = 4 - rank;
  const first = rank === 1;
  const numberRow = first ? 1 : 0;
  return (
    <View style={{ gap: GAP }}>
      {Array.from({ length: layers }, (_, row) => (
        <View key={row} className="flex-row" style={{ gap: GAP }}>
          {[0, 1, 2].map((column) => {
            const numbered = row === numberRow && column === 1;
            return (
              <View
                key={column}
                style={{ width: PIECE, height: PIECE, borderRadius: 9 }}
                className={
                  "items-center justify-center " +
                  (first ? "bg-card" : numbered ? "bg-line" : "bg-on-primary/15")
                }
              >
                {numbered ? (
                  <Text allowFontScaling={false} className="type-number-rank text-primary">
                    {rank}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Winner({
  row,
  you,
  averaged,
}: {
  row: ResultRow | undefined;
  you: boolean;
  averaged: boolean;
}) {
  if (!row || row.rank === null) return <View className="w-[110px]" />;
  const first = row.rank === 1;
  const name = you ? "You" : row.name;
  const result = resultText(row, averaged);
  return (
    <View
      accessible
      accessibilityLabel={"Place " + row.rank + ", " + name + ", " + result}
      className="w-[110px] items-center"
    >
      <View className={first ? "rounded-full border-4 border-card" : ""}>
        <Avatar name={row.name} path={row.avatarPath} size={first ? 84 : 56} />
      </View>
      <View className={"items-center px-0.5 pb-2 " + (first ? "pt-3" : "pt-2")}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          className="type-label-control text-center text-on-primary"
        >
          {name}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
          style={TABULAR}
          className={(first ? "type-time-mine" : "type-time-result") + " text-on-primary"}
        >
          {result}
        </Text>
      </View>
      <Steps rank={row.rank} />
    </View>
  );
}

// The people on the podium: a place and a real time.
export function winnersOf(rows: ResultRow[], averaged: boolean): ResultRow[] {
  return rows
    .filter(
      (row) =>
        row.rank !== null &&
        row.rank <= 3 &&
        (averaged ? row.averageKind === "time" : row.singleCs !== null),
    )
    .slice(0, 3);
}

// The winners on the stage: first in the middle, second left, third right. People who share a place
// stand equally high.
export function Podium({
  winners,
  myId,
  averaged,
}: {
  winners: ResultRow[];
  myId: string | null;
  averaged: boolean;
}) {
  return (
    <View className="mt-1">
      <Confetti />
      <View className="flex-row items-end justify-center gap-2.5">
        {[winners[1], winners[0], winners[2]].map((row, index) => (
          <Winner
            key={row?.profileId ?? "none" + index}
            row={row}
            you={row !== undefined && row.profileId === myId}
            averaged={averaged}
          />
        ))}
      </View>
    </View>
  );
}
