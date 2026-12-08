import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

// `title` is optional: the auth screens use the bare back arrow, the in-app screens add a title.
export function BackHeader({ title }: { title?: string }) {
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
      {title ? (
        <Text accessibilityRole="header" className="ml-1 flex-1 font-heading text-xl text-ink">
          {title}
        </Text>
      ) : null}
    </View>
  );
}
