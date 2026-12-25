import { createElement } from "react";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

// Web fallback: the browser's own date and time inputs (the Expo picker has no web support). Same
// props as the native file, so the sheet does not care which one it gets.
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
  const text =
    mode === "date"
      ? value.getFullYear() + "-" + pad(value.getMonth() + 1) + "-" + pad(value.getDate())
      : pad(value.getHours()) + ":" + pad(value.getMinutes());

  function onChange(event: { target: { value: string } }) {
    const raw = event.target.value;
    if (raw === "") return;
    if (mode === "date") {
      const [y, m, d] = raw.split("-").map(Number);
      if (!y || !m || !d) return;
      onPick(new Date(y, m - 1, d, value.getHours(), value.getMinutes()));
      return;
    }
    const [h, min] = raw.split(":").map(Number);
    if (h === undefined || min === undefined || Number.isNaN(h) || Number.isNaN(min)) return;
    onPick(new Date(value.getFullYear(), value.getMonth(), value.getDate(), h, min));
  }

  const input = createElement("input", {
    type: mode,
    value: text,
    onChange,
    "aria-label": mode === "date" ? "Date" : "Time",
    style: {
      width: "100%",
      boxSizing: "border-box",
      height: 48,
      padding: "0 12px",
      fontSize: 16,
      borderRadius: 14,
      border: "1px solid " + colors.line,
      backgroundColor: colors.tint,
      color: colors.ink,
    },
  });

  return (
    <View className="mt-3 rounded-2xl bg-card p-2">
      {input}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Done"
        onPress={onClose}
        className="mt-2 min-h-[44px] items-center justify-center rounded-lg bg-primary/10 active:bg-primary/20"
      >
        <Text className="font-body-medium text-base text-primary">Done</Text>
      </Pressable>
    </View>
  );
}
