import { useId, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { LogoMark } from "@/components/ui/logo-mark";
import { BADGE } from "@/features/auth/getting-in/drawings";
import type { Layout } from "@/features/auth/getting-in/layout";
import { LENGTH, between, ease, part } from "@/features/auth/getting-in/motion";
import { colors } from "@/theme/colors";

// How far away the eye is while the badge turns.
const EYE = 1300;

// A browser scrolls a hidden overflow to the field that gets the focus, which would move the drawing out
// of the badge. "clip" cannot be scrolled; React Native does not know the word.
const CLIP = (Platform.OS === "web" ? "clip" : "hidden") as "hidden";

// One side of the badge: it turns with `turn`, and only the side you look at is drawn.
export function BadgeFace({
  side,
  active,
  turn,
  height,
  blue = side === "front",
  children,
}: {
  side: "front" | "back";
  // The person can use this side.
  active: boolean;
  turn: SharedValue<number>;
  height: SharedValue<number>;
  // Blue with the logo, or white.
  blue?: boolean;
  children: ReactNode;
}) {
  const start = side === "front" ? 0 : -180;
  const style = useAnimatedStyle(() => {
    const time = part(turn.get(), 0.56, 1.6);
    const share = ease.move(time);
    const bend = Math.sin(share * Math.PI) ** 2;
    const lift = Math.sin(time * Math.PI) ** 2;
    const frontSeen = share < 0.5;
    return {
      height: height.get(),
      opacity: frontSeen === (side === "front") ? 1 : 0,
      transform: [
        { perspective: EYE },
        { translateY: -5 * lift },
        { rotateY: start + 180 * share + "deg" },
        { scale: 1 - 0.035 * bend },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents={active ? "auto" : "none"}
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      style={[
        {
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          borderRadius: 34,
          boxShadow: BADGE.shadow,
          backgroundColor: blue ? BADGE.blue : colors.card,
        },
        style,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { borderRadius: 34, overflow: CLIP }]}>
        {blue ? <BlueLight /> : null}
        {children}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            marginLeft: -24,
            width: 48,
            height: 9,
            borderRadius: 5,
            backgroundColor: blue ? BADGE.slot : BADGE.whiteSlot,
            boxShadow: blue ? BADGE.slotShadow : BADGE.whiteSlotShadow,
          }}
        />
      </View>
    </Animated.View>
  );
}

function BlueLight() {
  const name = "badge" + useId().replace(/[^\w]/g, "");
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* The light is 300 by 230 around a point 50 below the edge. The rest is taller than any badge, so its
          end never shows. */}
      <Svg width="100%" height={900} viewBox="0 0 342 900" preserveAspectRatio="xMidYMin slice">
        <Defs>
          <RadialGradient
            id={name}
            gradientUnits="userSpaceOnUse"
            cx={0}
            cy={0}
            r={1}
            gradientTransform="translate(171 50) scale(300 230)"
          >
            <Stop offset={0} stopColor={colors.stageGlow} />
            <Stop offset={0.52} stopColor={BADGE.light[0]} />
            <Stop offset={1} stopColor={BADGE.light[1]} />
          </RadialGradient>
        </Defs>
        <Rect width={342} height={900} fill={`url(#${name})`} />
      </Svg>
    </View>
  );
}

// The front of the badge: the logo on blue, and the white part with the question. On the way from the
// first screen the white part comes up last, and the logo flies in from outside.
export function FrontSide({
  layout,
  enter,
  flies,
  height,
  shown,
  children,
}: {
  layout: Layout;
  enter: SharedValue<number>;
  // The logo of the first screen lands here, so this one waits for it.
  flies: boolean;
  height: SharedValue<number>;
  // The questions fade when they are exchanged (log in, can't log in, accounts).
  shown: SharedValue<number>;
  children: ReactNode;
}) {
  const white = useAnimatedStyle(() => ({
    transform: [{ translateY: between(height.get(), 0, ease.move(part(enter.get(), 0.8, 1.48))) }],
  }));
  const logo = useAnimatedStyle(() => ({
    opacity: flies && enter.get() < LENGTH.enter ? 0 : 1,
  }));
  const words = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <>
      <Animated.View
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: layout.logoY - layout.logoSize / 2,
            alignItems: "center",
          },
          logo,
        ]}
      >
        <LogoMark size={layout.logoSize} on="blue" full />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, white]}>
        <View className="absolute inset-x-0 bg-card" style={{ top: layout.blue, height: 2000 }} />
        <Animated.View style={[StyleSheet.absoluteFill, words]}>{children}</Animated.View>
      </Animated.View>
    </>
  );
}
