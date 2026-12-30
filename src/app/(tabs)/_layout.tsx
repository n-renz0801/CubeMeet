import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { useDerivedValue } from "react-native-reanimated";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { TabPill, type TabName } from "@/components/ui/tab-pill";
import { useFirstScreenFirst } from "@/features/auth/getting-in/looked-around";
import { comingTime, pillUp, useOpened } from "@/features/home/coming-up";
import { colors } from "@/theme/colors";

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

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="cubemeets" options={{ title: "Cubemeets" }} />
      <Tabs.Screen name="communities" options={{ title: "Communities" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
