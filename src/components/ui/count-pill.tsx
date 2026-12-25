import { Text, View } from "react-native";

// A count at the right end of a header, for example the number of friends.
export function CountPill({ count, label }: { count: number; label: string }) {
  return (
    <View accessible accessibilityLabel={label} className="rounded-full bg-ink/[0.06] px-3 py-1">
      <Text
        maxFontSizeMultiplier={1.3}
        className="font-body-medium text-sm text-ink"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}
