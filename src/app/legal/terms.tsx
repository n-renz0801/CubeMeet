import { Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

// TEMPORARY stub. The plain-language draft replaces it with the legal screens (Phase 2).
export default function TermsScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="w-full max-w-[420px] self-center px-5 pt-6">
        <Text accessibilityRole="header" className="mb-2 font-heading text-2xl text-ink">
          Terms
        </Text>
        <Text className="font-body text-base leading-6 text-ink">
          The Terms are coming soon. They will be published here before CubeMeet opens to the
          public.
        </Text>
      </View>
    </View>
  );
}
