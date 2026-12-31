import { Tabs, type BottomTabBarProps, type BottomTabNavigationOptions } from "expo-router/js-tabs";
import { useNavigationState } from "expo-router/react-navigation";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { OnScreenContext } from "@/components/ui/arrive";
import { TabPill, type TabName } from "@/components/ui/tab-pill";
import { useFirstScreenFirst } from "@/features/auth/getting-in/looked-around";
import { comingTime, pillUp, useOpened } from "@/features/home/coming-up";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

// The name of each route in the pill, and back.
const ROUTES: Record<TabName, string> = {
  home: "index",
  cubemeets: "cubemeets",
  communities: "communities",
  profile: "profile",
};
const NAMES = Object.keys(ROUTES) as TabName[];

function TabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const route = state.routes[state.index];
  const { tabBarStyle } = descriptors[route.key].options;
  // Home sets this while it is one blue page, so the pill has no white behind it.
  const style = StyleSheet.flatten(tabBarStyle as StyleProp<ViewStyle>);

  const up = useDerivedValue(() => pillUp(comingTime.get()));
  const leaving = useFirstScreenFirst();
  const opened = useOpened();
  // Home is about to give way to the first screen, or the splash still stands over it.
  if ((leaving || !opened) && route.name === ROUTES.home) return null;

  function select(tab: TabName) {
    const target = state.routes.find((item) => item.name === ROUTES[tab]);
    if (!target) return;
    // The chosen tab hears this too and goes back to its top (useScrollToTop).
    const event = navigation.emit({
      type: "tabPress",
      target: target.key,
      canPreventDefault: true,
    });
    if (target.key !== route.key && !event.defaultPrevented) {
      navigation.navigate(target.name, target.params);
    }
  }

  return (
    <TabPill
      current={NAMES.find((name) => ROUTES[name] === route.name) ?? "home"}
      onStage={style?.backgroundColor === colors.primary}
      up={up}
      onSelect={select}
    />
  );
}

// Which tab was open before.
let before = 0;

// The page of the chosen tab fades in over the one before it. Tabs lie beside each other, so nothing
// slides. A page fades as one picture: else Android fades each of its layers, and the white under the
// blue flashes through.
function TabPage({ name, alone, children }: TabPageProps) {
  const open = useNavigationState((state) => state.index);
  const place = useNavigationState((state) => state.routes.findIndex((it) => it.name === name));
  const here = open === place;
  // The very first tab is simply there.
  const [first] = useState(alone);
  const shown = useSharedValue(first ? 1 : 0);
  useLayoutEffect(() => {
    const fade = { duration: times.fade, easing: curves.fade };
    if (here) {
      const from = before;
      before = place;
      // Android puts the page further to the right on top, whichever is the new one. Then that one fades
      // away, and the new one is already there under it.
      shown.set(LAST_ON_TOP && from > place ? 1 : withTiming(1, fade));
    } else if (LAST_ON_TOP && place > open) shown.set(withTiming(0, fade));
    // The one that goes stays whole under the new one until that is all there.
    else shown.set(withDelay(times.fade, withTiming(0, { duration: REST })));
  }, [here, open, place, shown]);
  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View
      needsOffscreenAlphaCompositing
      pointerEvents={here ? "auto" : "none"}
      style={[{ flex: 1 }, fading]}
    >
      <OnScreenContext value={here}>{children}</OnScreenContext>
    </Animated.View>
  );
}

type TabPageProps = {
  // Its route.
  name: string;
  // It is the open one, and no other was opened yet. Home also loads the others before that.
  alone: boolean;
  children: ReactNode;
};

const LAST_ON_TOP = Platform.OS === "android";
const REST = 60;
const OPTIONS: BottomTabNavigationOptions = {
  headerShown: false,
  sceneStyle: { backgroundColor: "transparent" },
  // The router moves nothing itself. It only keeps the tab before on the screen for this long.
  transitionSpec: { animation: "timing", config: { duration: times.fade + REST } },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={OPTIONS}
      screenLayout={({ navigation, route, children }) => (
        <TabPage
          name={route.name}
          alone={navigation.isFocused() && navigation.getState().history.length < 2}
        >
          {children}
        </TabPage>
      )}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="cubemeets" options={{ title: "Cubemeets" }} />
      <Tabs.Screen name="communities" options={{ title: "Communities" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
