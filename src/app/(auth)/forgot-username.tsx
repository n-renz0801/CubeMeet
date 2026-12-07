import { Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

// TEMPORARY stub: replaced by the real forgot-username screen in a later step.
export default function ForgotUsernameScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="px-5 pt-6">
        <Text accessibilityRole="header" className="mb-1 font-heading text-2xl text-ink">
          Find your username
        </Text>
        <Text className="font-body text-sm text-gray-600">
          This screen is built in a later step.
        </Text>
      </View>
    </View>
  );
}
