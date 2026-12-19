import { StyleSheet, View } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";

import { CubeArt } from "./cubemeet-cube-art";

// Concluded look of the Cubemeet page header (owner picture, 19 Dec 2026): the cube inside a
// laurel wreath. Decoration only and hidden from screen readers: the Concluded chip and the note
// under the header say it in words.

// The box keeps the layout width of the cube; the wreath is wider and overflows into the header's
// side padding, so the name keeps its room.
const BOX_WIDTH = 104;
const BOX_HEIGHT = 132;
const SVG_WIDTH = 140;
const SVG_HEIGHT = 148;
// The wreath is centered on the body of the cube (a little above the middle of the box).
const CENTER_X = 70;
const CENTER_Y = 67;
const SVG_LEFT = -18;
const SVG_TOP = -8;
const RADIUS = 58;
const LEAF_COUNT = 8;
const LEAF_COLOR = "#FFFFFF";
const LEAF_OPACITY = 0.3;
const STEM_OPACITY = 0.35;

type Leaf = { key: string; cx: number; cy: number; rotate: number };

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

// One side of the wreath. The angle is measured from straight down; the two branches leave a gap
// at the top. Leaves alternate outside and inside the stem and lean toward the tip.
function branch(side: 1 | -1): { stem: string; leaves: Leaf[] } {
  const point = (angle: number, radius: number): [number, number] => [
    CENTER_X + side * radius * Math.sin(toRadians(angle)),
    CENTER_Y + radius * Math.cos(toRadians(angle)),
  ];
  const [x0, y0] = point(12, RADIUS);
  const [x1, y1] = point(152, RADIUS);
  const sweep = side === 1 ? 0 : 1;
  const stem =
    "M" +
    x0.toFixed(1) +
    " " +
    y0.toFixed(1) +
    " A" +
    RADIUS +
    " " +
    RADIUS +
    " 0 0 " +
    sweep +
    " " +
    x1.toFixed(1) +
    " " +
    y1.toFixed(1);

  const leaves: Leaf[] = [];
  for (let index = 0; index < LEAF_COUNT; index += 1) {
    const angle = 22 + index * 18;
    const inner = index % 2 === 1;
    const [cx, cy] = point(angle, RADIUS + (inner ? -4.5 : 4.5));
    const along = side === 1 ? -angle - 90 : angle - 90;
    leaves.push({
      key: side + "-" + index,
      cx,
      cy,
      rotate: along + (inner ? -30 : 30) * side,
    });
  }
  return { stem, leaves };
}

const BRANCHES = [branch(1), branch(-1)];

// The cube from the header, inside the wreath. Same size as the plain cube plus room for the wreath.
export function ConcludedCubeArt({ e = 52 }: { e?: number }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: BOX_WIDTH,
        height: BOX_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={StyleSheet.absoluteFill}>
        <Svg
          width={SVG_WIDTH}
          height={SVG_HEIGHT}
          viewBox={"0 0 " + SVG_WIDTH + " " + SVG_HEIGHT}
          style={{ position: "absolute", left: SVG_LEFT, top: SVG_TOP }}
        >
          {BRANCHES.map((side) => (
            <Path
              key={side.stem}
              d={side.stem}
              fill="none"
              stroke={LEAF_COLOR}
              strokeOpacity={STEM_OPACITY}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          ))}
          {BRANCHES.flatMap((side) => side.leaves).map((leaf) => (
            <Ellipse
              key={leaf.key}
              cx={leaf.cx}
              cy={leaf.cy}
              rx={3.4}
              ry={7.5}
              fill={LEAF_COLOR}
              fillOpacity={LEAF_OPACITY}
              rotation={leaf.rotate}
              origin={leaf.cx.toFixed(1) + ", " + leaf.cy.toFixed(1)}
            />
          ))}
        </Svg>
      </View>
      <CubeArt e={e} />
    </View>
  );
}
