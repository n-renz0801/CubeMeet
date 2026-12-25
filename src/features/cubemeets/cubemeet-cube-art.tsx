import { StyleSheet, View, type ViewStyle } from "react-native";

// Soft squares behind the header of the Cubemeet page. Decoration only.

// A soft, frosted square: stacked translucent rounded squares, each a little smaller than the one
// below, so the edge fades out like a blur (a real blur is not available on every phone). Not
// rotated, as in the reference. `strength` scales how visible it is.
function Frosted({
  size,
  color,
  strength,
  style,
}: {
  size: number;
  color: string;
  strength: number;
  style: ViewStyle;
}) {
  const layers = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <View style={[{ position: "absolute", width: size, height: size }, style]}>
      {layers.map((layer) => {
        const inset = layer * size * 0.045;
        return (
          <View
            key={layer}
            style={{
              position: "absolute",
              left: inset,
              top: inset,
              right: inset,
              bottom: inset,
              borderRadius: size * 0.24,
              backgroundColor: color,
              opacity: 0.032 * strength,
            }}
          />
        );
      })}
    </View>
  );
}

// The squares sit on a loose grid, one per cell, each smaller than its cell, so none touch or
// overlap (as in the reference). Mostly at the right, behind and above the cube.
const CELL = 68;
const CELL_INNER = 56;
const RIGHT_EDGE = 16;
const TOP_EDGE = 30;

type Square = { col: number; row: number; size: number; strength: number; color: string };

const SQUARES: Square[] = [
  { col: 0, row: 0, size: 56, strength: 1.1, color: "#FFFFFF" },
  { col: 1, row: 0, size: 44, strength: 0.7, color: "#FFFFFF" },
  { col: 0, row: 1, size: 50, strength: 0.9, color: "#BCD3FF" },
  { col: 2, row: 1, size: 56, strength: 1, color: "#FFFFFF" },
  { col: 1, row: 2, size: 48, strength: 0.8, color: "#BCD3FF" },
  { col: 3, row: 1, size: 42, strength: 0.6, color: "#BCD3FF" },
  { col: 2, row: 3, size: 44, strength: 0.7, color: "#FFFFFF" },
];

export function FrostedSquares() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {SQUARES.map((square) => (
        <Frosted
          key={square.col + "-" + square.row}
          size={square.size}
          color={square.color}
          strength={square.strength}
          style={{
            right: RIGHT_EDGE + square.col * CELL + (CELL_INNER - square.size) / 2,
            top: TOP_EDGE + square.row * CELL + (CELL_INNER - square.size) / 2,
          }}
        />
      ))}
    </View>
  );
}
