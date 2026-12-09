import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// The header backdrop of the Create Cubemeet screen, copied from the owner's picture
// p5-02-create-basic-details.png (chosen by the owner on 9 Dec 2026, session 44): cobalt at the
// top, a lighter blue in the middle and a pale fade, with floating 3D cubes at the top right.
// It covers the header gradient on THIS screen only. Decoration only.
// The blue part ends where the title row ends and the fade is finished before the step
// indicator starts, so the steps sit on the pale part, as in the picture. The sizes below follow
// the layout of the header (status bar, 8 px, a 44 px title row, then the steps 32 px lower).
export const CREATE_PAGE_BG = "#F3F6FE";

const TITLE_ROW = 44;
// How far under the title row the fade reaches (the steps start 32 px under the title row).
const FADE_BELOW_TITLE = 30;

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

export function CreateHeaderBackdrop({ extraBelowTitle = 0 }: { extraBelowTitle?: number }) {
  const insets = useSafeAreaInsets();
  // Bottom of the title row, measured from the top of the header.
  const titleBottom = insets.top + 8 + TITLE_ROW + extraBelowTitle;
  const height = titleBottom + FADE_BELOW_TITLE;
  const locations: [number, number, number, number] = [
    0,
    (titleBottom - 8) / height,
    (titleBottom + 12) / height,
    1,
  ];

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: CREATE_PAGE_BG }]}
    >
      <LinearGradient
        colors={["#0B4BE0", "#1D66F5", "#A9C7FF", CREATE_PAGE_BG]}
        locations={locations}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height }}
      />
      <Diamond size={14} opacity={0.18} style={{ right: 250, top: 20 }} />
      <Diamond size={18} opacity={0.14} style={{ right: 120, top: 8 }} />
      <Cube e={16} opacity={0.45} style={{ right: 204, top: 10 }} />
      <Cube e={26} opacity={0.55} style={{ right: 176, top: 34 }} />
      <Cube e={44} opacity={0.75} style={{ right: 84, top: 12 }} />
    </View>
  );
}
