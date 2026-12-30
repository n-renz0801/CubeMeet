import { Text, View, type LayoutChangeEvent } from "react-native";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { colors } from "@/theme/colors";

import { ScramblePreview } from "../scramble-preview";

// From here on a scramble gets the small letters: big cubes, Megaminx, Square-1.
const LONG = 90;

// The scramble of one attempt with its picture.
export function ScrambleCard({
  eventCode,
  scramble,
  loading,
  failed,
  height,
  onHeight,
  onRetry,
}: {
  eventCode: string;
  // Missing when the round has none for this attempt.
  scramble: string | undefined;
  // The scramble of an attempt that has just opened is on its way.
  loading: boolean;
  // The scrambles could not be read.
  failed: boolean;
  // While loading it is as high as the card before it, so the sheet stays where it is.
  height: number;
  onHeight: (height: number) => void;
  onRetry: () => void;
}) {
  if (scramble === undefined && loading) {
    return (
      <View
        accessible
        accessibilityLabel="Loading the scramble"
        accessibilityState={{ busy: true }}
        style={{ height }}
        className="items-center justify-center rounded-card bg-tint"
      >
        <Spinner size={24} color={colors.primary} />
      </View>
    );
  }
  const measure = (event: LayoutChangeEvent) => onHeight(event.nativeEvent.layout.height);
  if (scramble === undefined) {
    return (
      <View onLayout={measure} className="items-center gap-3 rounded-card bg-tint px-4 py-6">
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
    <View onLayout={measure} className="gap-[18px] rounded-card bg-tint px-4 pb-5 pt-4">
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
