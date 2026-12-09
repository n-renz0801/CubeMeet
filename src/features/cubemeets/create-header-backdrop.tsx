import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View, type ViewStyle } from "react-native";

// The header backdrop of the Create Cubemeet screen, copied from the owner's picture
// p5-02-create-basic-details.png (chosen by the owner on 9 Dec 2026, session 44): cobalt at the
// top, a lighter blue in the middle and a pale fade into the sheet at the bottom, with floating
// 3D cubes at the top right. It covers the header gradient on THIS screen only. Decoration only.
// The white title and the autosave chip sit on the dark part; the step labels sit on the pale part.
// To tune where the dark part ends, change the numbers in BACKDROP_STOPS (0 is the top of the
// header, 1 is the bottom).
const BACKDROP_COLORS = ["#0B4BE0", "#1D66F5", "#A9C7FF", "#F3F6FE"] as const;
const BACKDROP_STOPS = [0, 0.52, 0.72, 0.88] as const;

const CUBE_TOP = "#D6E6FF";
const CUBE_LEFT = "#4C86F5";
const CUBE_RIGHT = "#2F66E6";

// One isometric cube made of three flat faces. `e` is the edge length in points; the box is
// 1.732 * e wide and 2 * e high.
function Cube({ e, style, opacity = 1 }: { e: number; style: ViewStyle; opacity?: number }) {
  const a = e * 0.866;
  return (
    <View
      pointerEvents="none"
      style={[{ position: "absolute", width: 2 * a, height: 2 * e, opacity }, style]}
    >
      <View
        style={{
          position: "absolute",
          left: a - e / 2,
          top: 0,
          width: e,
          height: e,
          backgroundColor: CUBE_TOP,
          transform: [{ scaleX: 1.2247 }, { scaleY: 0.7071 }, { rotate: "45deg" }],
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0.75 * e,
          width: a,
          height: e,
          backgroundColor: CUBE_LEFT,
          transform: [{ skewY: "30deg" }],
        }}
      />
      <View
        style={{
          position: "absolute",
          left: a,
          top: 0.75 * e,
          width: a,
          height: e,
          backgroundColor: CUBE_RIGHT,
          transform: [{ skewY: "-30deg" }],
        }}
      />
    </View>
  );
}

// A small flat diamond, like the loose cube pieces in the picture.
function Diamond({ size, style, opacity }: { size: number; style: ViewStyle; opacity: number }) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 5,
          backgroundColor: "#FFFFFF",
          opacity,
          transform: [{ rotate: "45deg" }],
        },
        style,
      ]}
    />
  );
}

export function CreateHeaderBackdrop() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <LinearGradient
        colors={BACKDROP_COLORS}
        locations={BACKDROP_STOPS}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Diamond size={26} opacity={0.12} style={{ left: 28, top: 118 }} />
      <Diamond size={14} opacity={0.18} style={{ left: 150, top: 40 }} />
      <Diamond size={18} opacity={0.14} style={{ right: 14, top: 150 }} />
      <Cube e={22} opacity={0.5} style={{ right: 168, top: 44 }} />
      <Cube e={30} opacity={0.6} style={{ right: 12, top: 96 }} />
      <Cube e={52} opacity={0.75} style={{ right: 96, top: 30 }} />
      <Cube e={18} opacity={0.45} style={{ right: 70, top: 128 }} />
    </View>
  );
}
