import "../../global.css";
// One weight per import: the package's main entry would put all its weights and italics in the app.
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { Figtree_800ExtraBold } from "@expo-google-fonts/figtree/800ExtraBold";
import { RedHatDisplay_700Bold } from "@expo-google-fonts/red-hat-display/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AuthProvider } from "@/features/auth/auth-provider";
import { ComingUp } from "@/features/home/coming-overlay";
import { NotificationsProvider } from "@/features/notifications/notifications-provider";

// Keep the splash screen visible until the fonts are ready.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Keys must match the font names in tailwind.config.js.
  const [loaded, error] = useFonts({
    RedHatDisplay_700Bold,
    // Our copies: in the original the aligned "9" is too wide, so times shake (scripts/fix-time-digits.py).
    RedHatDisplay_800ExtraBold: require("../../assets/fonts/RedHatDisplay_800ExtraBold.ttf"),
    RedHatDisplay_900Black: require("../../assets/fonts/RedHatDisplay_900Black.ttf"),
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,
    // The WCA event icons (MIT license, see assets/fonts). Not in tailwind.config.js: only EventIcon uses it.
    CubingIcons: require("../../assets/fonts/cubing-icons.ttf"),
  });

  useEffect(() => {
    // Also hide on error so a font problem never leaves the app stuck on the splash screen.
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <AuthProvider>
      <NotificationsProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
          <Stack.Screen name="notifications" options={{ headerShown: false }} />
        </Stack>
        <ComingUp />
      </NotificationsProvider>
    </AuthProvider>
  );
}
