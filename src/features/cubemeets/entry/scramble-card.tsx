import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";

import { ScramblePreview } from "../scramble-preview";

// From here on a scramble gets the small letters: big cubes, Megaminx, Square-1.
const LONG = 90;

// The scramble of one attempt with its picture.
export function ScrambleCard({
  eventCode,
  scramble,
  failed,
  onRetry,
}: {
  eventCode: string;
  // Missing when the round has none for this attempt.
  scramble: string | undefined;
  // The scrambles could not be read.
  failed: boolean;
  onRetry: () => void;
}) {
  if (scramble === undefined) {
    return (
      <View className="items-center gap-3 rounded-card bg-tint px-4 py-6">
        <Text className="type-body-small text-center text-muted">
          {failed ? "Couldn\u2019t load the scramble" : "No scramble for this attempt"}
        </Text>
        {failed ? <Button label="Try again" variant="secondary" onPress={onRetry} /> : null}
      </View>
    );
  }
  const moves = scramble.trim().split(/\s+/);
  const long = scramble.length > LONG;
  return (
    <View className="gap-[18px] rounded-card bg-tint px-4 pb-5 pt-4">
      {/* Wider gaps than a space, so nobody reads two moves as one. */}
      <Text
        selectable
        accessibilityLabel={"Scramble: " + moves.join(" ")}
        className={(long ? "type-scramble-long" : "type-scramble-short") + " text-ink"}
      >
        {moves.join(long ? "   " : "    ")}
      </Text>
      <ScramblePreview event={eventCode} scramble={scramble} centered />
    </View>
  );
}
