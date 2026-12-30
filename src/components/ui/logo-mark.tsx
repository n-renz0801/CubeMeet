import { useId } from "react";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import drawings from "@/components/ui/logo-drawings.json";

type Part = keyof typeof drawings.colors.onWhite;

type LogoMarkProps = {
  // The height; the mark is a little narrower than it is high.
  size?: number;
  // What it stands on: white (or a pale color), or the blue stage.
  on?: "white" | "blue";
  // Always the full drawing, for a small mark that grows into a large one.
  full?: boolean;
};

// The CubeMeet mark, "Hand in hand": a cube whose two arms make the M. The shapes and colors are in
// logo-drawings.json, taken from Figma; scripts/build-icons.py draws the app icon and splash from the
// same file. Up to 48 high it uses the small drawing, which has fewer and larger pieces.
// Decorative: the name always stands next to it.
export function LogoMark({ size = 32, on = "white", full = false }: LogoMarkProps) {
  const { width, height, pieces } = size <= 48 && !full ? drawings.small : drawings.full;
  const colors = on === "blue" ? drawings.colors.onBlue : drawings.colors.onWhite;
  // Two marks on one web page share the document, so every gradient needs its own name.
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg
      width={(size * width) / height}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Defs>
        {pieces.map(({ part, from, to }, index) => (
          <LinearGradient
            key={index}
            id={`logo-${id}-${index}`}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={colors[part as Part][0]} />
            <Stop offset={1} stopColor={colors[part as Part][1]} />
          </LinearGradient>
        ))}
      </Defs>
      {pieces.map(({ d }, index) => (
        <Path key={index} d={d} fill={`url(#logo-${id}-${index})`} />
      ))}
    </Svg>
  );
}
