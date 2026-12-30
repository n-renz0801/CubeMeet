import { useId, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { colors } from "@/theme/colors";

// How far the white sheet of a page reaches over the stage.
export const SHEET_OVERLAP = 30;

// The cobalt light of the stage: dark at the top, a glow right of the middle. The box is stretched over
// the stage, whatever its height. Its shape (100 by 152) makes the stretched glow the ellipse of Figma.
export function StageLight() {
  // On web the pages under this one stay in the document: with the same names, the light of a hidden
  // page would be used, and nothing drawn.
  const name = "stage" + useId().replace(/[^\w]/g, "");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 100 152" preserveAspectRatio="none">
        <Defs>
          <LinearGradient
            id={name + "Base"}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={0}
            x2={12}
            y2={159}
          >
            <Stop offset={0} stopColor={colors.stageDeep} />
            <Stop offset={0.38} stopColor={colors.stageMid} />
            <Stop offset={0.78} stopColor={colors.primary} />
            <Stop offset={1} stopColor={colors.primary} />
          </LinearGradient>
          <RadialGradient
            id={name + "Glow"}
            gradientUnits="userSpaceOnUse"
            cx={75}
            cy={74}
            r={84.6}
          >
            <Stop offset={0} stopColor={colors.stageGlow} stopOpacity={0.95} />
            <Stop offset={1} stopColor={colors.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={100} height={152} fill={`url(#${name}Base)`} />
        <Rect width={100} height={152} fill={`url(#${name}Glow)`} />
      </Svg>
    </View>
  );
}

// The glow over the cobalt at a height of the right edge, 0 (top) to 1: how strong and how far out.
function glowAt(share: number) {
  const away = Math.min(1, Math.hypot(100 - 75, share * 152 - 74) / 84.6);
  return {
    stopColor: away < 0.5 ? colors.stageGlow : colors.accent,
    stopOpacity: 0.95 * (1 - away),
  };
}

// The two corners of the stage beside the round top of the sheet, for a stage that lies over the sheet
// instead of under it. `height` is how high the whole stage is, for the same light as beside them.
export function StageCorners({ height }: { height: number }) {
  const name = "corner" + useId().replace(/[^\w]/g, "");
  const size = SHEET_OVERLAP;
  const whole = Math.max(height + size, 1);
  return (
    <View
      pointerEvents="none"
      aria-hidden
      className="flex-row justify-between"
      // One point over the stage, so no line shows between them.
      style={{ marginTop: -1 }}
    >
      <Svg width={size} height={size}>
        <Path d={`M0 0H${size}A${size} ${size} 0 0 0 0 ${size}Z`} fill={colors.primary} />
      </Svg>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={name} x1={0} y1={0} x2={0} y2={1}>
            <Stop offset={0} {...glowAt(height / whole)} />
            <Stop offset={1} {...glowAt(1)} />
          </LinearGradient>
        </Defs>
        <Path d={`M0 0H${size}V${size}A${size} ${size} 0 0 0 0 0Z`} fill={colors.primary} />
        <Path d={`M0 0H${size}V${size}A${size} ${size} 0 0 0 0 0Z`} fill={`url(#${name})`} />
      </Svg>
    </View>
  );
}

// The cobalt top of a main page. It is as high as what stands on it, so a small page gets a small
// stage. `toolbar` is a Toolbar with on="stage". `art` lies behind the words: a picture that places
// itself (position absolute). Used through Page, which lays the white sheet over its bottom edge.
export function Stage({
  toolbar,
  art,
  fill = false,
  light = <StageLight />,
  children,
}: {
  toolbar?: ReactNode;
  art?: ReactNode;
  // The whole screen is stage, with nothing under it: room for the floating pill instead of the sheet.
  fill?: boolean;
  // In place of the usual light: Home lets it come in slowly once.
  light?: ReactNode;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="overflow-hidden"
      style={
        fill
          ? { flexGrow: 1, paddingBottom: insets.bottom + 108 }
          : { paddingBottom: SHEET_OVERLAP }
      }
    >
      {light}
      <View className="w-full max-w-[640px] self-center">
        {art ? (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={StyleSheet.absoluteFill}
          >
            {art}
          </View>
        ) : null}
        {toolbar}
        {children ?? <View className="h-4" />}
      </View>
    </View>
  );
}
