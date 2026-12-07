import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

// Same value as the `error` token in tailwind.config.js (Ionicons needs a plain color string).
const ERROR = "#C62828";

// Form errors use the `error` color together with the alert icon and the message,
// so color is never the only signal.
export function FormError({ message }: { message: string }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-start gap-2 rounded-lg border border-error bg-card px-3 py-2.5"
    >
      <Ionicons name="alert-circle-outline" size={18} color={ERROR} style={{ marginTop: 1 }} />
      <Text className="flex-1 font-body text-sm leading-5 text-error">{message}</Text>
    </View>
  );
}
