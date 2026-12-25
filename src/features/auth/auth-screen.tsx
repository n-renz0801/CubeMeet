import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { LogoMark } from "@/components/ui/logo-mark";
import { goBackOr, Screen } from "@/components/ui/screen";

// The frame of the log-in, sign-up and recovery screens: the shared Screen, with the name of the app
// above the form.
export function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Screen title={title} onBack={() => goBackOr("/")}>
      <View className="w-full max-w-[420px] self-center">
        <View className="mb-6 flex-row items-center gap-2.5">
          <LogoMark size={32} />
          <Text className="font-heading-extrabold text-lg text-ink">CubeMeet</Text>
        </View>
        {children}
      </View>
    </Screen>
  );
}
