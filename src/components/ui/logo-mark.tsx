import { View } from "react-native";

import { colors } from "@/theme/colors";

// The CubeMeet mark: a 3x3 face on ink with one blue sticker. The app icon and the splash are the same
// drawing (scripts/build-icons.py). Decorative: the name always stands next to it.
export function LogoMark({ size = 32 }: { size?: number }) {
  const pad = size * 0.2;
  const gap = size * 0.045;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        padding: pad,
        gap,
        borderRadius: size * 0.22,
        backgroundColor: colors.ink,
      }}
    >
      {[0, 1, 2].map((row) => (
        <View key={row} style={{ flex: 1, flexDirection: "row", gap }}>
          {[0, 1, 2].map((column) => (
            <View
              key={column}
              style={{
                flex: 1,
                borderRadius: size * 0.035,
                backgroundColor: row === 0 && column === 2 ? colors.primary : colors.onPrimary,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
