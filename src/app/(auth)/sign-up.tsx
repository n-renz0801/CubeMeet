import { Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";

export default function SignUpScreen() {
  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <View className="px-5 pt-6">
        <Text accessibilityRole="header" className="mb-1 font-heading text-2xl text-ink">
          Create account
        </Text>
        <Text className="font-body text-sm text-gray-600">
          The sign-up form is built in a later step.
        </Text>
      </View>
    </View>
  );
}
