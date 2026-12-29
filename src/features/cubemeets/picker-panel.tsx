import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { Platform, View } from "react-native";

import { Button } from "@/components/ui/button";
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
    <View className="gap-2 pt-3">
      <DateTimePicker
        value={value}
        mode={mode}
        display={mode === "date" ? "inline" : "spinner"}
        themeVariant="light"
        accentColor={colors.primary}
        onValueChange={(_event, selected) => onPick(selected)}
      />
      <Button label="Done" variant="secondary" onPress={onClose} />
    </View>
  );
}
