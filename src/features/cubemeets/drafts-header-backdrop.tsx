import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { CREATE_PAGE_BG } from "./create-header-backdrop";

// The header backdrop of the Your drafts screen, copied from the owner's reference picture
// (session 50, 9 Dec 2026): blue that is deepest at the top left and brighter toward the right,
// a few small flat squares on the right side, a CIRCULAR white glow in the lower right corner that
// the squares dissolve into, and a fade into the pale page color under the subtitle.
// The blue gradient is diagonal (a circular one needs an SVG library). The white glow is drawn as
// stacked, nearly transparent circles that share one center, which blends smoothly outward.
// Decoration only. The glow stays right of the subtitle, so white text keeps its contrast.
const FADE_HEIGHT = 44;

// Tune the glow with these four numbers:
// GLOW_RADIUS: how big the circle is (bigger reaches higher and further left).
// GLOW_CENTER_RIGHT: the center's distance from the right edge.
// GLOW_CENTER_BOTTOM: the center's distance from the bottom edge (negative is below the edge,
// so the white sits lower).
// GLOW_STRENGTH: how white the middle gets, 0 to 1 (1 is fully white).
const GLOW_RADIUS = 150;
const GLOW_CENTER_RIGHT = 20;
const GLOW_CENTER_BOTTOM = -30;
const GLOW_STRENGTH = 0.92;
const GLOW_RINGS = 20;
// Each ring adds a little white; together they reach GLOW_STRENGTH at the center.
const RING_ALPHA = 1 - Math.pow(1 - GLOW_STRENGTH, 1 / GLOW_RINGS);
const RINGS = Array.from({ length: GLOW_RINGS }, (_, i) => {
  const radius = (GLOW_RADIUS * (i + 1)) / GLOW_RINGS;
  return {
    radius,
    right: GLOW_CENTER_RIGHT - radius,
    bottom: GLOW_CENTER_BOTTOM - radius,
  };
});

type Block = {
  right: number;
  top: number;
  size: number;
  // "light" is pale blue at low opacity, "dark" is deep blue at low opacity.
  tone: "light" | "dark";
  alpha: number;
};

// `top` counts from the top of the header.
const BLOCKS: Block[] = [
  { right: 0, top: 6, size: 24, tone: "light", alpha: 0.36 },
  { right: 40, top: 0, size: 18, tone: "light", alpha: 0.28 },
  { right: 72, top: 16, size: 22, tone: "light", alpha: 0.32 },
  { right: 104, top: 6, size: 16, tone: "dark", alpha: 0.34 },
  { right: 14, top: 44, size: 20, tone: "dark", alpha: 0.38 },
  { right: 52, top: 52, size: 24, tone: "light", alpha: 0.3 },
  { right: 88, top: 60, size: 18, tone: "light", alpha: 0.24 },
  { right: 0, top: 84, size: 22, tone: "light", alpha: 0.34 },
  { right: 32, top: 96, size: 18, tone: "dark", alpha: 0.36 },
  { right: 70, top: 104, size: 22, tone: "light", alpha: 0.32 },
  { right: 104, top: 92, size: 16, tone: "light", alpha: 0.22 },
  { right: 12, top: 128, size: 22, tone: "light", alpha: 0.38 },
  { right: 48, top: 140, size: 18, tone: "dark", alpha: 0.32 },
  { right: 84, top: 134, size: 20, tone: "light", alpha: 0.3 },
];

export function DraftsHeaderBackdrop() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <LinearGradient
        colors={["#1239C4", "#2457EA", "#3F7DF6"]}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {BLOCKS.map((block) => (
        <View
          key={block.right + "-" + block.top}
          style={{
            position: "absolute",
            right: block.right,
            top: block.top,
            width: block.size,
            height: block.size,
            borderRadius: 4,
            backgroundColor:
              block.tone === "light"
                ? "rgba(190,215,255," + block.alpha + ")"
                : "rgba(20,70,220," + block.alpha + ")",
          }}
        />
      ))}
      {RINGS.map((ring, index) => (
        <View
          key={index}
          style={{
            position: "absolute",
            right: ring.right,
            bottom: ring.bottom,
            width: ring.radius * 2,
            height: ring.radius * 2,
            borderRadius: ring.radius,
            backgroundColor: "rgba(243,246,254," + RING_ALPHA.toFixed(4) + ")",
          }}
        />
      ))}
      <LinearGradient
        colors={[CREATE_PAGE_BG + "00", CREATE_PAGE_BG]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: FADE_HEIGHT }}
      />
    </View>
  );
}
