import { View } from "react-native";

import { emblemGrid } from "./emblem-grid";

type CommunityEmblemProps = {
  name: string;
  // Side of the square in px (40 on the Profile tab rows).
  size?: number;
};

// The generated 3x3 sticker emblem on its own, without the cover band and the white ring of
// `CommunityCover`. Same name gives the same grid. Decorative: the name is always shown as text.
export function CommunityEmblem({ name, size = 40 }: CommunityEmblemProps) {
  const cells = emblemGrid(name);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden bg-card"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), gap: 1 }}
    >
      {[0, 1, 2].map((row) => (
        <View key={row} className="flex-1 flex-row" style={{ gap: 1 }}>
          {cells.slice(row * 3, row * 3 + 3).map((color, column) => (
            <View key={column} className="flex-1" style={{ backgroundColor: color }} />
          ))}
        </View>
      ))}
    </View>
  );
}
