import { memo, useId } from "react";
import { Platform } from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Image,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text,
} from "react-native-svg";

import { initials } from "@/components/ui/avatar";
import { avatarUrl } from "@/features/auth/avatar-api";

import {
  BAR,
  BLUE,
  BODY,
  CUBE_BOX,
  EMPTY,
  GLOW,
  HEAD,
  JOIN,
  PERSON,
  PIECE,
  PLUS,
  SHOULDERS,
  STEP,
  STICKER,
  WHITE,
  YOU,
  type Shade,
  type Side,
  type Tone,
} from "./cube-shapes";

export type CubePerson = { id: string; name: string; path: string | null };

// Whose cube it is.
export type CubeMe = { name: string; path: string | null };
export const NOBODY: CubeMe = { name: "", path: null };

// The middle of the front. you: your own photo, or your initials on white. join: the orange place that is yours when
// you tap "Count me in". person: one more of the others.
export type CubeMiddle = "you" | "join" | "person";

type Sticker =
  | { kind: "plain"; colors: [string, string] }
  | { kind: "empty" }
  | { kind: "join" }
  | { kind: "letters"; name: string; tone: Tone; path: string | null };

const THREE = [0, 1, 2];
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const MIDDLE = 4;

// Without an account the cube has colors instead of people. "w" is white, "b" blue, row by row.
export const PLAIN: Record<Side, string> = {
  top: "bbwbbbwbb",
  right: "wwwbbwbbw",
  front: "wwwwbbwbb",
};
const plain = (side: Side, index: number): Sticker => ({
  kind: "plain",
  colors: (PLAIN[side][index] === "w" ? WHITE : BLUE)[side],
});

const HIDDEN =
  Platform.OS === "web"
    ? { "aria-hidden": true }
    : {
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants" as const,
      };

function move(side: Side, index: number): string {
  const { column, row } = STEP[side];
  const x = index % 3;
  const y = Math.floor(index / 3);
  return `translate(${column[0] * x + row[0] * y} ${column[1] * x + row[1] * y})`;
}

function Shading({ id, shade, colors }: { id: string; shade: Shade; colors: [string, string] }) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={shade.from[0]}
      y1={shade.from[1]}
      x2={shade.to[0]}
      y2={shade.to[1]}
    >
      <Stop offset={0} stopColor={colors[0]} />
      <Stop offset={1} stopColor={colors[1]} />
    </LinearGradient>
  );
}

function OneSticker({
  side,
  index,
  sticker,
  id,
  small,
}: {
  side: Side;
  index: number;
  sticker: Sticker;
  id: string;
  small: boolean;
}) {
  const { d, shade, edge, center, flat } = STICKER[side];
  const own = id + side + index;
  // Something drawn flat around 0,0 lands on this side.
  const onSide = `matrix(${flat.join(" ")} ${center.join(" ")})`;

  if (sticker.kind === "empty") {
    return (
      <G transform={move(side, index)}>
        <Path d={d} fill={EMPTY.fill} fillOpacity={side === "front" ? 0.2 : 0.1} />
        {side === "front" ? (
          <G clipPath={`url(#${id}${side}Clip)`}>
            <G transform={onSide} fill={EMPTY.edge} fillOpacity={0.3}>
              <Circle cx={0} cy={HEAD.y} r={HEAD.radius} />
              <Path d={SHOULDERS} />
            </G>
          </G>
        ) : null}
        <Path
          d={edge.d}
          fill="none"
          stroke={EMPTY.edge}
          strokeOpacity={side === "front" ? 0.62 : 0.42}
          strokeWidth={edge.width}
        />
      </G>
    );
  }

  const colors =
    sticker.kind === "plain"
      ? sticker.colors
      : sticker.kind === "join"
        ? JOIN.colors
        : sticker.tone.colors;
  return (
    <G transform={move(side, index)}>
      <Defs>
        <Shading id={own} shade={shade} colors={colors} />
      </Defs>
      <Path d={d} fill={`url(#${own})`} />
      {sticker.kind === "join" ? (
        <G transform={onSide}>
          <Path d={PLUS} fill={JOIN.text} />
        </G>
      ) : null}
      {sticker.kind === "letters" ? (
        <G transform={onSide}>
          <Text
            x={0}
            y={6.7}
            textAnchor="middle"
            fontFamily="RedHatDisplay_800ExtraBold"
            fontSize={19}
            letterSpacing={-0.4}
            fill={sticker.tone.text}
          >
            {initials(sticker.name)}
          </Text>
        </G>
      ) : null}
      {small ? null : (
        <Path d={edge.d} fill="none" stroke={`url(#${id}${side}Edge)`} strokeWidth={edge.width} />
      )}
      {sticker.kind === "letters" && sticker.path !== null ? (
        // Covers the initials, which stay when it cannot load.
        <G clipPath={`url(#${id}${side}Clip)`}>
          <G transform={onSide}>
            <Image
              x={-23}
              y={-23}
              width={46}
              height={46}
              href={avatarUrl(sticker.path)}
              preserveAspectRatio="xMidYMid slice"
            />
          </G>
        </G>
      ) : null}
    </G>
  );
}

// The cube with the people of one Cubemeet as its stickers: first the front, row by row, then the side.
// Places nobody has are see-through. Decorative: the page says in words who is in it.
export const PeopleCube = memo(function PeopleCube({
  height,
  people,
  middle,
  me = NOBODY,
  small = false,
}: {
  height: number;
  // Null without an account: a cube with colors only.
  people: CubePerson[] | null;
  middle: CubeMiddle;
  me?: CubeMe;
  // In a row: without the shine along the stickers.
  small?: boolean;
}) {
  // Two cubes on one web page share the document, so every name must be its own.
  const id = "cube" + useId().replace(/[^\w]/g, "");

  function stickerOf(side: Side, index: number): Sticker {
    const onFront = side === "front";
    if (onFront && index === MIDDLE && middle === "join") return { kind: "join" };
    if (people === null || side === "top") {
      return side === "top" && people !== null
        ? { kind: "plain", colors: BLUE.top }
        : plain(side, index);
    }
    const kept = middle === "person" ? 0 : 1;
    if (onFront && index === MIDDLE && kept === 1) {
      return { kind: "letters", name: me.name, tone: YOU, path: me.path };
    }
    const place = onFront ? index - (index > MIDDLE ? kept : 0) : 9 - kept + index;
    const person = people[place];
    if (!person) return { kind: "empty" };
    // Each row starts one shade further, so no two neighbours are the same.
    const tone = PERSON[side][(index + Math.floor(index / 3)) % 3];
    return { kind: "letters", name: person.name, tone, path: person.path };
  }

  return (
    <Svg
      width={(height * CUBE_BOX.width) / CUBE_BOX.height}
      height={height}
      viewBox={`0 0 ${CUBE_BOX.width} ${CUBE_BOX.height}`}
      {...HIDDEN}
    >
      <Defs>
        {(["top", "right", "front"] as const).map((side) => (
          <Shading
            key={side}
            id={id + side + "Piece"}
            shade={PIECE[side].shade}
            colors={PIECE[side].colors}
          />
        ))}
        {(["top", "right", "front"] as const).map((side) => {
          const { from, to } = STICKER[side].edge.shade;
          return (
            <LinearGradient
              key={side}
              id={id + side + "Edge"}
              gradientUnits="userSpaceOnUse"
              x1={from[0]}
              y1={from[1]}
              x2={to[0]}
              y2={to[1]}
            >
              <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0.9} />
              <Stop offset={0.42} stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0.12} />
            </LinearGradient>
          );
        })}
        {(["right", "front"] as const).map((side) => (
          <ClipPath key={side} id={id + side + "Clip"}>
            <Path d={STICKER[side].d} />
          </ClipPath>
        ))}
        <RadialGradient
          id={id + "Glow"}
          gradientUnits="userSpaceOnUse"
          cx={GLOW.center[0]}
          cy={GLOW.center[1]}
          r={GLOW.radius}
        >
          <Stop offset={0.3} stopColor={GLOW.color} stopOpacity={0.62} />
          <Stop offset={0.62} stopColor={GLOW.color} stopOpacity={0.2} />
          <Stop offset={1} stopColor={GLOW.color} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      <Path d={BODY.d} fill={BODY.fill} />
      {(["right", "front"] as const).map((side) =>
        THREE.map((row) => (
          <Path
            key={side + row}
            d={BAR[side].d}
            fill={BAR[side].fill}
            transform={move(side, row * 3)}
          />
        )),
      )}
      <Path d={BAR.top.d} fill={BAR.top.fill} />
      {(["right", "front", "top"] as const).map((side) =>
        NINE.map((index) => (
          <Path
            key={side + index}
            d={PIECE[side].d}
            fill={`url(#${id}${side}Piece)`}
            transform={move(side, index)}
          />
        )),
      )}
      {middle === "join" ? <Path d={GLOW.d} fill={`url(#${id}Glow)`} /> : null}
      {(["top", "right", "front"] as const).map((side) =>
        NINE.map((index) => (
          <OneSticker
            key={side + index}
            side={side}
            index={index}
            sticker={stickerOf(side, index)}
            id={id}
            small={small}
          />
        )),
      )}
    </Svg>
  );
});
