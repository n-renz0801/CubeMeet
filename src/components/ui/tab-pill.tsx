import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type DerivedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/components/ui/icon";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

export type TabName = "home" | "cubemeets" | "communities" | "profile";

const TABS: { name: TabName; label: string; icon: IconName; size: number }[] = [
  { name: "home", label: "Home", icon: "home", size: 27 },
  { name: "cubemeets", label: "Cubemeets", icon: "meets", size: 27 },
  { name: "communities", label: "Communities", icon: "people", size: 30 },
  { name: "profile", label: "Profile", icon: "profile", size: 27 },
];

const WIDTH = 300;
const HEIGHT = 66;
// One pixel of edge and five of room, so the chosen round is 54 high.
const INSET = 6;
const CELL = (WIDTH - INSET * 2) / TABS.length;
// What a tab page keeps free at its bottom, above the safe area.
export const TAB_ROOM = 108;
const above = (safe: number) => Math.max(safe + 4, 26);
// How far its top stands above the bottom of the screen.
export const tabPillTop = (safe: number) => above(safe) + HEIGHT;
const CLEAR_WHITE = "rgba(255, 255, 255, 0)";

// The icon turns blue as the round under it arrives.
function TabIcon({ tab, x }: { tab: (typeof TABS)[number]; x: SharedValue<number> }) {
  const place = TABS.indexOf(tab) * CELL;
  const blue = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - Math.abs(x.get() - place) / CELL),
  }));
  return (
    <View>
      <Icon name={tab.icon} size={tab.size} color={colors.navy} />
      <Animated.View style={[StyleSheet.absoluteFill, blue]}>
        <Icon name={tab.icon} size={tab.size} color={colors.primary} />
      </Animated.View>
    </View>
  );
}

// The four tabs in a floating pill, icons only. It lies over the page, so the page keeps room for it
// (`tab` on Page). It does not know the routes: the tab layout tells it which one is chosen.
export function TabPill({
  current,
  onStage = false,
  up,
  onSelect,
}: {
  current: TabName;
  // The page is blue to its bottom: no white fade behind the pill.
  onStage?: boolean;
  // How far it has come up from below the screen, 0 to 1. Without it, it is there.
  up?: DerivedValue<number>;
  // Also called for the chosen tab, which then goes back to its top.
  onSelect: (tab: TabName) => void;
}) {
  const insets = useSafeAreaInsets();
  const index = TABS.findIndex((tab) => tab.name === current);
  const x = useSharedValue(index * CELL);

  useEffect(() => {
    x.set(
      withTiming(index * CELL, {
        duration: times.slide,
        easing: curves.move,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [index, x]);

  const chosen = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const bottom = above(insets.bottom);

  const rising = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - (up ? up.get() : 1)) * (HEIGHT + bottom + 34) }],
  }));
  const fading = useAnimatedStyle(() => ({ opacity: up ? up.get() : 1 }));

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" }}
    >
      {onStage ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", left: 0, right: 0, bottom: 0, height: bottom + 98 },
            fading,
          ]}
        >
          <LinearGradient
            colors={[CLEAR_WHITE, colors.card]}
            locations={[0, 0.62]}
            style={{ flex: 1 }}
          />
        </Animated.View>
      )}
      <Animated.View
        accessibilityRole="tablist"
        style={[
          {
            width: WIDTH,
            height: HEIGHT,
            marginBottom: bottom,
            borderRadius: HEIGHT / 2,
            borderWidth: 1,
            borderColor: colors.tint,
            backgroundColor: colors.line,
            boxShadow: "0px 1px 2px rgba(10, 26, 92, 0.1), 0px 14px 34px rgba(10, 26, 92, 0.24)",
            flexDirection: "row",
            padding: INSET - 1,
          },
          rising,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: INSET - 1,
              top: INSET - 1,
              width: CELL,
              height: HEIGHT - INSET * 2,
              borderRadius: HEIGHT / 2,
              backgroundColor: colors.picked,
            },
            chosen,
          ]}
        />
        {TABS.map((tab) => {
          const selected = tab.name === current;
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              aria-selected={selected}
              onPress={() => {
                if (!selected) feel.tick();
                onSelect(tab.name);
              }}
              className="flex-1 items-center justify-center rounded-full active:opacity-60"
            >
              <TabIcon tab={tab} x={x} />
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}
