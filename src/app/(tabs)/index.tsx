import { Redirect } from "expo-router";
import { View } from "react-native";

import { useSession } from "@/features/auth/auth-provider";
import { useFirstScreenFirst } from "@/features/auth/getting-in/looked-around";
import { useOpened } from "@/features/home/coming-up";
import { HomeScreen } from "@/features/home/home-screen";

export default function HomeRoute() {
  const { session } = useSession();
  const opened = useOpened();
  // Blue like the intro that follows, so no empty page shows in between.
  if (useFirstScreenFirst()) {
    return (
      <View className="flex-1 bg-primary">
        <Redirect href="/welcome" />
      </View>
    );
  }
  // Under the splash.
  if (!opened) return <View className="flex-1 bg-primary" />;
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  return <HomeScreen key={session?.user.id ?? "signed-out"} />;
}
