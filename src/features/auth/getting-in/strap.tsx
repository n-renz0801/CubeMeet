import { useId } from "react";
import { View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import { STRAP } from "@/features/auth/getting-in/drawings";
import { colors } from "@/theme/colors";

// How far apart the two bands are at the top of the screen, and how wide each is.
const SPREAD = 70;
const HALF = 8;
// The bands go on above the screen, so nothing ends in view while the badge comes down.
const BEYOND = 1.6;

// The strap the badge hangs on, drawn from the top edge of the badge up. `reach` is how far that edge is
// from the top of the screen.
export function Strap({ width, reach }: { width: number; reach: number }) {
  const name = "strap" + useId().replace(/[^\w]/g, "");
  const middle = width / 2;
  // From the buckle, 15 above the badge, to 24 above the screen, and on in the same direction.
  const rise = reach + 9;
  const height = rise * (1 + BEYOND) + 40;
  const buckleY = height - 32;
  const topY = buckleY - rise * (1 + BEYOND);
  const out = SPREAD * (1 + BEYOND);
  const span = Math.hypot(out, buckleY - topY);
  const across = ((buckleY - topY) / span) * HALF;
  const down = (out / span) * HALF;

  const band = (side: 1 | -1) => {
    const x = middle + side * out;
    return (
      `M${x - across} ${topY - side * down}L${middle - across} ${buckleY - side * down}` +
      `L${middle + across} ${buckleY + side * down}L${x + across} ${topY + side * down}Z`
    );
  };
  const light = (side: 1 | -1) => ({
    gradientUnits: "userSpaceOnUse" as const,
    x1: middle + side * SPREAD,
    y1: buckleY - rise,
    x2: middle,
    y2: buckleY,
  });

  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={{ position: "absolute", left: 0, top: 17 - height, width, height }}
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={name + "L"} {...light(-1)}>
            <Stop offset={0} stopColor={STRAP.left[0]} />
            <Stop offset={1} stopColor={STRAP.left[1]} />
          </LinearGradient>
          <LinearGradient id={name + "R"} {...light(1)}>
            <Stop offset={0} stopColor={STRAP.right[0]} />
            <Stop offset={1} stopColor={STRAP.right[1]} />
          </LinearGradient>
        </Defs>
        <Path d={band(1)} fill={`url(#${name}R)`} />
        <Path d={band(-1)} fill={`url(#${name}L)`} />
        <G transform={`translate(${middle} ${buckleY + 8}) scale(0.82)`}>
          <Rect x={-14} y={-20} width={28} height={20} rx={6} fill={colors.stageMid} />
          <Rect x={-14} y={-20} width={28} height={18.5} rx={6} fill={colors.accent} />
          <Path d={STRAP.hook} fill={STRAP.hookFill} fillRule="evenodd" />
        </G>
      </Svg>
    </View>
  );
}
