import { Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

export default function LoginScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="px-5 pt-6">
        <Text accessibilityRole="header" className="mb-1 font-heading text-2xl text-ink">
          Log in
        </Text>
        <Text className="font-body text-sm text-gray-600">
          The log-in form is built in the next step.
        </Text>
      </View>
    </View>
  );
}
