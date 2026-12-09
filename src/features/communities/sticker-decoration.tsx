import { View } from "react-native";

const TILE = 62;
const GAP = 10;

// The faint oversized 3 by 3 sticker grid at the top right of the community header (approved
// design p3e-01): white at about 10 percent, rotated about 12 degrees, cut off by the header's
// edges. Decoration only, so it is hidden from screen readers and ignores touches. Put it in the
// `decoration` slot of `GradientHeader`.
export function StickerDecoration() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{
        position: "absolute",
        right: -64,
        top: -28,
        gap: GAP,
        transform: [{ rotate: "12deg" }],
      }}
    >
      {[0, 1, 2].map((row) => (
        <View key={row} style={{ flexDirection: "row", gap: GAP }}>
          {[0, 1, 2].map((column) => (
            <View
              key={column}
              style={{
                width: TILE,
                height: TILE,
                borderRadius: 16,
                backgroundColor: "rgba(255,255,255,0.10)",
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
