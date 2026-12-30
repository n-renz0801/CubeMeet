import { memo, useId } from "react";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Image,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text,
} from "react-native-svg";

import { initials } from "@/components/ui/avatar";
import { avatarUrl } from "@/features/auth/avatar-api";

import { CELL } from "./cube-planes";
import { EMPTY, FLAT, GLOW, HEAD, PLUS, SHOULDERS, type Tone } from "./cube-shapes";

// One sticker, seen straight from the front.
export type FlatSticker =
  | { kind: "plain"; tone: Tone }
  // Nobody there yet. With the outline of a person on the front.
  | { kind: "empty"; person: boolean }
  | { kind: "join"; tone: Tone }
  | { kind: "letters"; name: string; tone: Tone; path: string | null };

// Room around a strip, so its edges stay smooth when it is turned.
export const ROOM = 2;
const STICKER = FLAT.sticker.size;

function Square({
  size,
  corner,
  ...paint
}: {
  size: number;
  corner: number;
  fill: string;
  fillOpacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
}) {
  return <Rect x={-size / 2} y={-size / 2} width={size} height={size} rx={corner} {...paint} />;
}

function Art({ sticker, id, own }: { sticker: FlatSticker; id: string; own: string }) {
  const { corner, rim } = FLAT.sticker;
  if (sticker.kind === "empty") {
    return (
      <G>
        <Square
          size={STICKER}
          corner={corner}
          fill={EMPTY.fill}
          fillOpacity={sticker.person ? 0.2 : 0.1}
        />
        {sticker.person ? (
          <G clipPath={`url(#${id}Clip)`} fill={EMPTY.edge} fillOpacity={0.3}>
            <Circle cx={0} cy={HEAD.y} r={HEAD.radius} />
            <Path d={SHOULDERS} />
          </G>
        ) : null}
        <Square
          size={STICKER - rim}
          corner={corner - rim / 2}
          fill="none"
          stroke={EMPTY.edge}
          strokeOpacity={sticker.person ? 0.62 : 0.42}
          strokeWidth={rim}
        />
      </G>
    );
  }
  const { tone } = sticker;
  return (
    <G>
      <Defs>
        <LinearGradient
          id={own}
          gradientUnits="userSpaceOnUse"
          x1={-STICKER / 2}
          y1={-STICKER / 2}
          x2={STICKER / 2}
          y2={STICKER / 2}
        >
          <Stop offset={0} stopColor={tone.colors[0]} />
          <Stop offset={1} stopColor={tone.colors[1]} />
        </LinearGradient>
      </Defs>
      <Square size={STICKER} corner={corner} fill={`url(#${own})`} />
      {sticker.kind === "join" ? <Path d={PLUS} fill={tone.text} /> : null}
      {sticker.kind === "letters" ? (
        <Text
          x={0}
          y={6.7}
          textAnchor="middle"
          fontFamily="RedHatDisplay_800ExtraBold"
          fontSize={19}
          letterSpacing={-0.4}
          fill={tone.text}
        >
          {initials(sticker.name)}
        </Text>
      ) : null}
      {sticker.kind === "letters" && sticker.path !== null ? (
        // Covers the initials, which stay when it cannot load.
        <G clipPath={`url(#${id}Clip)`}>
          <Image
            x={-STICKER / 2}
            y={-STICKER / 2}
            width={STICKER}
            height={STICKER}
            href={avatarUrl(sticker.path)}
            preserveAspectRatio="xMidYMid slice"
          />
        </G>
      ) : null}
      <Square
        size={STICKER - rim}
        corner={corner - rim / 2}
        fill="none"
        stroke={`url(#${id}Rim)`}
        strokeWidth={rim}
      />
    </G>
  );
}

function SharedDefs({ id }: { id: string }) {
  const half = STICKER / 2;
  return (
    <Defs>
      <LinearGradient
        id={id + "Rim"}
        gradientUnits="userSpaceOnUse"
        x1={-half * 0.6}
        y1={-half}
        x2={half * 0.48}
        y2={half}
      >
        <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0.9} />
        <Stop offset={0.42} stopColor="#FFFFFF" stopOpacity={0} />
        <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0.12} />
      </LinearGradient>
      <ClipPath id={id + "Clip"}>
        <Rect x={-half} y={-half} width={STICKER} height={STICKER} rx={FLAT.sticker.corner} />
      </ClipPath>
    </Defs>
  );
}

// Several rows of three stickers with the plastic around them: one row for a side of a layer, three for
// the top. `glow`: how many rows below the first one the orange sticker shines.
export const CubeStrip = memo(function CubeStrip({
  stickers,
  scale,
  top = false,
  glow,
}: {
  stickers: FlatSticker[];
  scale: number;
  top?: boolean;
  glow?: number;
}) {
  // Two cubes on one web page share the document, so every name must be its own.
  const id = "strip" + useId().replace(/[^\w]/g, "");
  const rows = stickers.length / 3;
  const width = 3 * CELL + 2 * ROOM;
  const height = rows * CELL + 2 * ROOM;
  const { piece } = FLAT;
  const look = top ? FLAT.top : FLAT.side;
  const at = (column: number, row: number) =>
    `translate(${ROOM + (column + 0.5) * CELL} ${ROOM + (row + 0.5) * CELL})`;
  return (
    <Svg width={width * scale} height={height * scale} viewBox={`0 0 ${width} ${height}`}>
      <SharedDefs id={id} />
      <Defs>
        <LinearGradient
          id={id + "Piece"}
          gradientUnits="userSpaceOnUse"
          x1={-piece.size * 0.4}
          y1={-piece.size / 2}
          x2={piece.size * 0.4}
          y2={piece.size / 2}
        >
          <Stop offset={0} stopColor={look.piece[0]} />
          <Stop offset={1} stopColor={look.piece[1]} />
        </LinearGradient>
        {glow === undefined ? null : (
          <RadialGradient
            id={id + "Glow"}
            gradientUnits="userSpaceOnUse"
            cx={0}
            cy={0}
            r={GLOW.radius}
          >
            <Stop offset={0.3} stopColor={GLOW.color} stopOpacity={0.62} />
            <Stop offset={0.62} stopColor={GLOW.color} stopOpacity={0.2} />
            <Stop offset={1} stopColor={GLOW.color} stopOpacity={0} />
          </RadialGradient>
        )}
      </Defs>
      <Rect
        x={ROOM - 0.5}
        y={ROOM - 0.5}
        width={3 * CELL + 1}
        height={rows * CELL + 1}
        fill={look.gap}
      />
      {stickers.map((_, index) => (
        <G key={index} transform={at(index % 3, Math.floor(index / 3))}>
          <Square size={piece.size} corner={piece.corner} fill={`url(#${id}Piece)`} />
        </G>
      ))}
      {glow === undefined ? null : (
        <G transform={at(1, glow)}>
          <Circle r={GLOW.radius} fill={`url(#${id}Glow)`} />
        </G>
      )}
      {stickers.map((sticker, index) => (
        <G key={index} transform={at(index % 3, Math.floor(index / 3))}>
          <Art sticker={sticker} id={id} own={id + index} />
        </G>
      ))}
    </Svg>
  );
});

// One sticker on its own, for the one that is lifted.
export function LooseArt({ sticker, scale }: { sticker: FlatSticker; scale: number }) {
  const id = "loose" + useId().replace(/[^\w]/g, "");
  const box = STICKER + 2 * ROOM;
  return (
    <Svg width={box * scale} height={box * scale} viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}>
      <SharedDefs id={id} />
      <Art sticker={sticker} id={id} own={id + "Own"} />
    </Svg>
  );
}
