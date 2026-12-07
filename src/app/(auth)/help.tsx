import { Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

export default function HelpScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="px-5 pt-6">
        <Text accessibilityRole="header" className="mb-1 font-heading text-2xl text-ink">
          Need help logging in?
        </Text>
        <Text className="font-body text-sm text-gray-600">
          The help options are built in a later step.
        </Text>
      </View>
    </View>
  );
}
