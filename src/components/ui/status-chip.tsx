import { Text, View } from "react-native";
import { colors } from "@/theme/colors";

// One look for every status in the app (Cubemeets, events and rounds). Dark text on a pale fill,
// all above 4.5 to 1, and the chip always carries its word.
const CHIPS = {
  draft: { label: "Draft", fill: colors.draftFill, text: colors.draft },
  upcoming: { label: "Upcoming", fill: colors.infoFill, text: colors.navy },
  ongoing: { label: "Ongoing", fill: colors.goFill, text: colors.go },
  completed: { label: "Completed", fill: colors.bone, text: colors.neutral },
  concluded: { label: "Concluded", fill: colors.bone, text: colors.neutral },
  ended: { label: "Ended", fill: colors.bone, text: colors.neutral },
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
