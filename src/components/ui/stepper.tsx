import { Text, View } from "react-native";

import { RoundButton } from "@/components/ui/round-button";
import { feel } from "@/lib/feel";
import { TABULAR } from "@/theme/tabular";

// A number with less and more at its ends ("3 rounds", "Top 12").
export function Stepper({
  text,
  lessLabel,
  moreLabel,
  canLess = true,
  canMore = true,
  onLess,
  onMore,
}: {
  text: string;
  // Spoken: the buttons are icons only.
  lessLabel: string;
  moreLabel: string;
  canLess?: boolean;
  canMore?: boolean;
  onLess: () => void;
  onMore: () => void;
}) {
  return (
    <View className="min-h-[54px] flex-row items-center justify-between rounded-full bg-tint px-[5px]">
      <RoundButton
        icon="minus"
        kind="white"
        size={44}
        label={lessLabel}
        disabled={!canLess}
        onPress={() => {
          feel.tick();
          onLess();
        }}
      />
      <Text
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.4}
        style={TABULAR}
        className="type-heading-section text-ink"
      >
        {text}
      </Text>
      <RoundButton
        icon="plus"
        kind="white"
        size={44}
        label={moreLabel}
        disabled={!canMore}
        onPress={() => {
          feel.tick();
          onMore();
        }}
      />
    </View>
  );
}
