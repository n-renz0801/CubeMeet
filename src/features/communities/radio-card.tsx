import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

// Same values as the `primary` and `ink` tokens (icons need plain color strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";

type RadioCardProps = {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  // Dimmed and not pressable (while the transfer request is being sent).
  disabled?: boolean;
};

// One of the stacked radio cards (Who can join on the Edit screen, Stay or Leave in the transfer
// dialog). The selected card has a light blue fill, a 2 px blue border and a filled radio dot (so
// color is never the only signal). The other card has a transparent 2 px border, so nothing moves
// when the choice changes.
export function RadioCard({
  title,
  description,
  selected,
  onPress,
  disabled = false,
}: RadioCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected, disabled }}
      accessibilityLabel={`${title}. ${description}`}
      onPress={disabled ? undefined : onPress}
      className={`min-h-[64px] flex-row items-center rounded-xl border-2 px-4 py-3 ${
        selected
          ? "border-primary bg-primary/10"
          : "border-transparent bg-surface active:bg-primary/5"
      }${disabled ? " opacity-60" : ""}`}
    >
      <Ionicons
        name={selected ? "radio-button-on" : "radio-button-off"}
        size={24}
        color={selected ? PRIMARY : INK}
      />
      <View className="ml-3 flex-1">
        <Text className="font-body-medium text-[17px] leading-6 text-ink">{title}</Text>
        <Text className="font-body text-[15px] leading-5 text-gray-600">{description}</Text>
      </View>
    </Pressable>
  );
}
