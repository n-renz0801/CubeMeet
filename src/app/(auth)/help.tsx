import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

type HelpRowProps = {
  title: string;
  hint: string;
  onPress: () => void;
};

function HelpRow({ title, hint, onPress }: HelpRowProps) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-3 rounded-lg border border-ink bg-card px-4 py-3 active:bg-ink/5"
    >
      <View className="flex-1">
        <Text className="font-body-semibold text-base text-ink">{title}</Text>
        <Text className="mt-0.5 font-body text-sm text-gray-600">{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={INK} />
    </Pressable>
  );
}

export default function HelpScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="px-5 pb-8 pt-6">
        <View className="w-full max-w-[420px] self-center">
          <Text accessibilityRole="header" className="mb-4 font-heading text-2xl text-ink">
            Need help logging in?
          </Text>
          <View className="gap-3">
            <HelpRow
              title="Reset your password"
              hint="We'll email you a code."
              onPress={() => router.push("/forgot-password")}
            />
            <HelpRow
              title="Find your username"
              hint="We'll email it to you."
              onPress={() => router.push("/forgot-username")}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
