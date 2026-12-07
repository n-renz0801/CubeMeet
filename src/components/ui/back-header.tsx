import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

export function BackHeader() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-row items-center border-b border-ink bg-card px-1 pb-1"
      style={{ paddingTop: insets.top }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
      >
        <Ionicons name="arrow-back" size={24} color={INK} />
      </Pressable>
    </View>
  );
}
