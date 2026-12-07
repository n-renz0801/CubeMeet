import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";

// Tailwind gray-600, the same gray as the secondary text in the rest of the app.
const GRAY_600 = "#4B5563";

export function SignedOutProfile() {
  return (
    <View className="flex-1 px-5 pt-8">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-gray-100">
        <Ionicons name="person-outline" size={26} color={GRAY_600} />
      </View>
      <Text accessibilityRole="header" className="mb-2 font-heading text-2xl leading-7 text-ink">
        Log in to see your profile
      </Text>
      <Text className="mb-6 font-body text-sm leading-5 text-gray-600">
        Create an account to build your cubing profile.
      </Text>
      <Button label="Log in" onPress={() => router.push("/login")} />
      <View className="mt-3">
        <Button
          label="Create account"
          variant="secondary"
          onPress={() => router.push("/sign-up")}
        />
      </View>
      <View className="mt-4 flex-row flex-wrap items-center justify-center gap-x-4">
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/legal/terms")}
          className="min-h-[44px] justify-center"
        >
          <Text className="font-body-semibold text-sm text-primary underline">Terms</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/legal/privacy")}
          className="min-h-[44px] justify-center"
        >
          <Text className="font-body-semibold text-sm text-primary underline">Privacy Policy</Text>
        </Pressable>
      </View>
    </View>
  );
}
