import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

// Interim error style (open item 11): red is reserved for DNF, so this uses an alert icon,
// an ink border and plain text.
export function FormError({ message }: { message: string }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-start gap-2 rounded-lg border border-ink bg-card px-3 py-2.5"
    >
      <Ionicons name="alert-circle-outline" size={18} color={INK} style={{ marginTop: 1 }} />
      <Text className="flex-1 font-body text-sm leading-5 text-ink">{message}</Text>
    </View>
  );
}
