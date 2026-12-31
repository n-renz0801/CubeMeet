import "../../global.css";
// One weight per import: the package's main entry would put all its weights and italics in the app.
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { Figtree_800ExtraBold } from "@expo-google-fonts/figtree/800ExtraBold";
import { RedHatDisplay_700Bold } from "@expo-google-fonts/red-hat-display/700Bold";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { Platform, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { PageHead } from "@/components/web/page-head";
import { AuthProvider } from "@/features/auth/auth-provider";
import { introPlayed } from "@/features/auth/getting-in/intro";
import { ComingUp, Opening } from "@/features/home/coming-overlay";
import { NotificationsProvider } from "@/features/notifications/notifications-provider";
import { PhoneNotifications, pushAvailable } from "@/features/notifications/push";
import { AppUpdates } from "@/features/updates/updates";
import { colors } from "@/theme/colors";

// Keep the splash screen visible until the fonts are ready; then Opening lets it go.
SplashScreen.preventAutoHideAsync();

// At the start the first screen takes the place of Home, and for a moment no page is drawn. Then this
// is seen instead of white: the cobalt of the splash.
function Behind() {
  const path = usePathname();
  return path === "/" || path === "/welcome" ? (
    <View className="absolute inset-0 bg-primary" />
  ) : null;
}

// How pages change. A page slides in from the right over the one before it, as on an iPhone; Android's
// own way is a fade that is hard to see. A form with a cross comes from below, a search page fades in.
// With less motion everything only fades.
const PAGE = Platform.OS === "android" ? "ios_from_right" : "default";
const FORMS = ["create-cubemeet", "communities/new", "communities/edit/[id]"];
const SEARCHES = ["cubemeet-search", "community-search"];

export default function RootLayout() {
  const still = useReducedMotion();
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

  // A font problem never leaves the app stuck on the splash screen.
  if (!loaded && !error) {
    return null;
  }

  return (
    <AuthProvider>
      <NotificationsProvider>
        <PageHead />
        <StatusBar style="dark" />
        <Behind />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: still ? "fade" : PAGE,
            contentStyle: { backgroundColor: colors.card },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ contentStyle: undefined }} />
          {/* The intro follows the splash on the same cobalt: a fade would let white through. */}
          <Stack.Screen
            name="(auth)"
            options={() => ({
              animation: introPlayed() ? "fade" : "none",
              contentStyle: { backgroundColor: colors.primary },
            })}
          />
          {FORMS.map((name) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ animation: still ? "fade" : "slide_from_bottom" }}
            />
          ))}
          {SEARCHES.map((name) => (
            <Stack.Screen key={name} name={name} options={{ animation: "fade" }} />
          ))}
        </Stack>
        <AppUpdates />
        {pushAvailable ? <PhoneNotifications /> : null}
        <ComingUp />
        <Opening />
      </NotificationsProvider>
    </AuthProvider>
  );
}
