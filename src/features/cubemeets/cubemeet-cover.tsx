import { View } from "react-native";

import { emblemGrid } from "@/features/communities/emblem-grid";
import { colors } from "@/theme/colors";

// The picture of a Cubemeet: a cube face on ink, with stickers picked from its name, so each one looks
// different and always the same. Communities have the same stickers without the ink around them.
// Decorative: the name and the status always stand next to it as text.
export function CubemeetCover({ name, size = 72 }: { name: string; size?: number }) {
  // Ink would vanish on the ink face, so those stickers are white.
  const cells = emblemGrid(name).map((color) => (color === colors.ink ? colors.onPrimary : color));
  const gap = size * 0.045;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        padding: size * 0.17,
        gap,
        borderRadius: 10,
        backgroundColor: colors.ink,
      }}
    >
      {[0, 1, 2].map((row) => (
        <View key={row} style={{ flex: 1, flexDirection: "row", gap }}>
          {cells.slice(row * 3, row * 3 + 3).map((color, column) => (
            <View key={column} style={{ flex: 1, borderRadius: 4, backgroundColor: color }} />
          ))}
        </View>
      ))}
    </View>
  );
}
