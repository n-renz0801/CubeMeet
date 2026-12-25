import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { Platform, Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";

// The native date or time picker (Android and iOS). Android shows the Material dialog, which opens
// when this component mounts and is unmounted by the caller after a pick or a dismiss. iOS shows
// the picker inline under the field with a Done button. Web has its own file, picker-panel.web.tsx.
export function PickerPanel({
  mode,
  value,
  onPick,
  onClose,
}: {
  mode: "date" | "time";
  value: Date;
  onPick: (value: Date) => void;
  onClose: () => void;
}) {
  if (Platform.OS === "android") {
    return (
      <DateTimePicker
        value={value}
        mode={mode}
        presentation="dialog"
        accentColor={colors.primary}
        onValueChange={(_event, selected) => {
          onPick(selected);
          onClose();
        }}
        onDismiss={onClose}
      />
    );
  }

  return (
    <View className="mt-3 rounded-2xl bg-card p-2">
      <DateTimePicker
        value={value}
        mode={mode}
        display={mode === "date" ? "inline" : "spinner"}
        themeVariant="light"
        accentColor={colors.primary}
        onValueChange={(_event, selected) => onPick(selected)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Done"
        onPress={onClose}
        className="mt-1 min-h-[44px] items-center justify-center rounded-lg bg-primary/10 active:bg-primary/20"
      >
        <Text className="font-body-medium text-base text-primary">Done</Text>
      </Pressable>
    </View>
  );
}
