import { LinearGradient } from "expo-linear-gradient";
import { View } from "react-native";

import type { CubemeetStatus } from "./cubemeets-api";

// PLACEHOLDER cover (session 42): a soft gradient with a 3 by 3 sticker grid. The real default
// cover image is still an open design question (screen 24). Colors follow the status only to keep
// the shell readable; the status word is always shown as text next to it.
const COVER_COLORS: Record<CubemeetStatus, [string, string]> = {
  draft: ["#7FB0FF", "#CFE0FF"],
  ongoing: ["#2BC4A8", "#B6F0DF"],
  upcoming: ["#8B7CF6", "#D9D2FF"],
  concluded: ["#9CA3AF", "#E5E7EB"],
};

const CELLS = [0, 1, 2];

// The radius prop overrides the corner radius (default: 19 percent of the size).
export function CubemeetCover({
  status,
  size = 84,
  radius: radiusOverride,
}: {
  status: CubemeetStatus;
  size?: number;
  radius?: number;
}) {
  const radius = radiusOverride ?? Math.round(size * 0.19);
  const gap = Math.max(2, Math.round(size * 0.03));
  const pad = Math.round(size * 0.2);

  return (
    <LinearGradient
      colors={COVER_COLORS[status]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: radius, padding: pad, overflow: "hidden" }}
    >
      <View style={{ flex: 1, gap }}>
        {CELLS.map((row) => (
          <View key={row} style={{ flex: 1, flexDirection: "row", gap }}>
            {CELLS.map((column) => (
              <View
                key={column}
                style={{
                  flex: 1,
                  borderRadius: 4,
                  backgroundColor:
                    (row + column) % 2 === 0 ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.45)",
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </LinearGradient>
  );
}
