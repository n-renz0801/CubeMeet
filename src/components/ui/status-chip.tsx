import { Text, View } from "react-native";

// One look for every status in the app (Cubemeets, events and rounds). Dark text on a pale fill,
// all above 4.5 to 1, and the chip always carries its word.
const CHIPS = {
  draft: { label: "Draft", fill: "#FFEDD5", text: "#9A3412" },
  upcoming: { label: "Upcoming", fill: "#E0E7FF", text: "#1B3FB8" },
  ongoing: { label: "Ongoing", fill: "#DCFCE7", text: "#166534" },
  completed: { label: "Completed", fill: "#E5E7EB", text: "#374151" },
  concluded: { label: "Concluded", fill: "#E5E7EB", text: "#374151" },
  ended: { label: "Ended", fill: "#E5E7EB", text: "#374151" },
} as const;

export type ChipStatus = keyof typeof CHIPS;

export function statusLabel(status: ChipStatus): string {
  return CHIPS[status].label;
}

export function StatusChip({ status }: { status: ChipStatus }) {
  const chip = CHIPS[status];
  return (
    <View
      accessible
      accessibilityLabel={"Status: " + chip.label}
      className="rounded-full px-2.5 py-1"
      style={{ backgroundColor: chip.fill }}
    >
      <Text
        maxFontSizeMultiplier={1.3}
        className="font-body-medium text-sm"
        style={{ color: chip.text }}
      >
        {chip.label}
      </Text>
    </View>
  );
}
