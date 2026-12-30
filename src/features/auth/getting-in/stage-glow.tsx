import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";

import { SKY } from "@/features/auth/getting-in/drawings";
import { colors } from "@/theme/colors";

// The cobalt behind the badge: a little darker at the top.
export function GettingInSky() {
  const name = "sky" + useId().replace(/[^\w]/g, "");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={name} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={64}>
            <Stop offset={0} stopColor={SKY} />
            <Stop offset={1} stopColor={colors.primary} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill={`url(#${name})`} />
      </Svg>
    </View>
  );
}

// The light that follows what stands in the middle. Whoever draws it moves it.
export function Glow({ radius }: { radius: number }) {
  const name = "glow" + useId().replace(/[^\w]/g, "");
  return (
    <Svg width={radius * 2} height={radius * 2} viewBox="0 0 100 100" opacity={0.42}>
      <Defs>
        <RadialGradient id={name} gradientUnits="userSpaceOnUse" cx={50} cy={50} r={50}>
          <Stop offset={0} stopColor={colors.stageGlow} />
          <Stop offset={0.42} stopColor={colors.stageGlow} stopOpacity={0.55} />
          <Stop offset={1} stopColor={colors.stageGlow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${name})`} />
    </Svg>
  );
}
