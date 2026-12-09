import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Ellipse, Line, Polygon } from "react-native-svg";

// Header art of the Cubemeet page (owner picture p5-10, session 54). PLACEHOLDER for the default
// cover image, which is still an open design question. Decoration only: the Cubemeet name is the
// content.

type Point = [number, number];

// The cube follows the reference: pale white and light blue stickers, thin mid-blue gaps and no
// dark outline. The left face is lit, the right face is a little shaded.
const GAP = 0.05;
const TOP_BASE = "#8DB3F9";
const LEFT_BASE = "#5F8EEE";
const RIGHT_BASE = "#3F6BD6";
// The outline of the cube and the lines between its faces.
const OUTLINE = "#1B3FB8";
const OUTLINE_WIDTH = 2.4;

const TOP_STICKERS = [
  "#FFFFFF",
  "#F3F8FF",
  "#FFFFFF",
  "#F3F8FF",
  "#FFFFFF",
  "#EAF2FF",
  "#FFFFFF",
  "#F3F8FF",
  "#FFFFFF",
];
const LEFT_STICKERS = [
  "#DCE9FF",
  "#CBDDFB",
  "#E3EEFF",
  "#CBDDFB",
  "#DCE9FF",
  "#B9D1F8",
  "#E3EEFF",
  "#CBDDFB",
  "#DCE9FF",
];
const RIGHT_STICKERS = [
  "#8FAEE9",
  "#7C9DE2",
  "#8FAEE9",
  "#7C9DE2",
  "#86A6E6",
  "#7396DE",
  "#8FAEE9",
  "#7C9DE2",
  "#86A6E6",
];

function toPoints(points: Point[]): string {
  return points.map((point) => point[0].toFixed(2) + "," + point[1].toFixed(2)).join(" ");
}

// A face is a parallelogram: an origin and two edge vectors. Stickers are the 3 by 3 cells of it.
function Face({
  origin,
  u,
  v,
  base,
  colors,
}: {
  origin: Point;
  u: Point;
  v: Point;
  base: string;
  colors: string[];
}) {
  const at = (s: number, t: number): Point => [
    origin[0] + s * u[0] + t * v[0],
    origin[1] + s * u[1] + t * v[1],
  ];
  const stickers: { key: string; points: string; color: string }[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const s0 = column / 3 + GAP;
      const s1 = (column + 1) / 3 - GAP;
      const t0 = row / 3 + GAP;
      const t1 = (row + 1) / 3 - GAP;
      stickers.push({
        key: row + "-" + column,
        points: toPoints([at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)]),
        color: colors[row * 3 + column],
      });
    }
  }
  return (
    <>
      <Polygon
        points={toPoints([at(0, 0), at(1, 0), at(1, 1), at(0, 1)])}
        fill={base}
        stroke={base}
        strokeWidth={1}
        strokeLinejoin="round"
      />
      {stickers.map((sticker) => (
        <Polygon
          key={sticker.key}
          points={sticker.points}
          fill={sticker.color}
          stroke={sticker.color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      ))}
    </>
  );
}

// Room under the cube for its soft shadow.
const SHADOW_ROOM = 14;

// One upright isometric cube with a 3 by 3 sticker grid on each of its three faces and a soft
// shadow under it. `e` is the edge length in points; the box is 1.732 * e wide and
// 2 * e + 14 high.
export function CubeArt({ e = 56 }: { e?: number }) {
  const a = e * 0.866;
  const height = 2 * e + SHADOW_ROOM;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 2 * a, height }}
    >
      <Svg width={2 * a} height={height} viewBox={"0 0 " + 2 * a + " " + height}>
        {[1, 0.7, 0.45].map((scale) => (
          <Ellipse
            key={scale}
            cx={a}
            cy={2 * e}
            rx={a * 0.95 * scale}
            ry={e * 0.2 * scale}
            fill="#0B3AA8"
            opacity={0.1}
          />
        ))}
        <Face
          origin={[0, e / 2]}
          u={[a, -e / 2]}
          v={[a, e / 2]}
          base={TOP_BASE}
          colors={TOP_STICKERS}
        />
        <Face
          origin={[0, e / 2]}
          u={[a, e / 2]}
          v={[0, e]}
          base={LEFT_BASE}
          colors={LEFT_STICKERS}
        />
        <Face
          origin={[a, e]}
          u={[a, -e / 2]}
          v={[0, e]}
          base={RIGHT_BASE}
          colors={RIGHT_STICKERS}
        />
        <Polygon
          points={toPoints([
            [a, 0],
            [2 * a, e / 2],
            [2 * a, 1.5 * e],
            [a, 2 * e],
            [0, 1.5 * e],
            [0, e / 2],
          ])}
          fill="none"
          stroke={OUTLINE}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinejoin="round"
        />
        <Line
          x1={a}
          y1={e}
          x2={0}
          y2={e / 2}
          stroke={OUTLINE}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinecap="round"
        />
        <Line
          x1={a}
          y1={e}
          x2={2 * a}
          y2={e / 2}
          stroke={OUTLINE}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinecap="round"
        />
        <Line
          x1={a}
          y1={e}
          x2={a}
          y2={2 * e}
          stroke={OUTLINE}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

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
