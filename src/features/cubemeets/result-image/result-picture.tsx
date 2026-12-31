import { useId, type Ref } from "react";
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

import { EVENT_ICON_FONT } from "../event-icon";

import type { Drawing, Part, Stop as Tone } from "./drawing";
import { placesOf, widthOf } from "./text-size";

const stopsOf = (stops: Tone[]) =>
  stops.map(({ at, color, opacity = 1 }) => (
    <Stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />
  ));

// On phones react-native-svg moves the wrong sign when two belong closer together, so the point of
// "8.74" would touch the 8. A time gets a place for every sign there.
function placed(part: Extract<Part, { kind: "text" }>) {
  const { text, font, size, spacing, x, centered } = part;
  if (Platform.OS === "web" || font === "icons" || !/^[\d:.]+$/.test(text)) {
    return { x, textAnchor: centered ? ("middle" as const) : ("start" as const) };
  }
  const share = spacing / size;
  const from = centered ? x - widthOf(text, font, size, share) / 2 : x;
  return { x: placesOf(text, font, size, share).map((place) => from + place), kerning: 0 };
}

// Draws a picture at any width. It is one single svg, so it can be saved as an image as it is.
export function ResultPicture({
  drawing,
  width,
  ref,
}: {
  drawing: Drawing;
  width: number;
  ref?: Ref<Svg>;
}) {
  const { parts, width: w, height: h } = drawing;
  // More than one is on the page, so every name in it needs to be its own.
  const id = "p" + useId().replace(/[^\w]/g, "") + "-";
  return (
    <Svg ref={ref} width={width} height={(width * h) / w} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        {parts.map((part, index) => {
          if (part.kind === "path" && typeof part.fill === "object") {
            const [x1, y1, x2, y2] = part.fill.line;
            return (
              <LinearGradient
                key={index}
                id={id + index}
                gradientUnits="userSpaceOnUse"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
              >
                {stopsOf(part.fill.stops)}
              </LinearGradient>
            );
          }
          if (part.kind === "glow") {
            return (
              <RadialGradient
                key={index}
                id={id + index}
                gradientUnits="userSpaceOnUse"
                cx={0}
                cy={0}
                r={100}
              >
                {stopsOf(part.stops)}
              </RadialGradient>
            );
          }
          if (part.kind === "photo") {
            const r = part.size / 2;
            return (
              <ClipPath key={index} id={id + index}>
                <Circle cx={part.x + r} cy={part.y + r} r={r} />
              </ClipPath>
            );
          }
          return null;
        })}
      </Defs>
      {parts.map((part, index) => {
        if (part.kind === "path") {
          const { d, fill, opacity, stroke, strokeWidth, strokeOpacity, round, move, scale } = part;
          const path = (
            <Path
              key={index}
              d={d}
              fill={
                fill === undefined
                  ? "none"
                  : typeof fill === "string"
                    ? fill
                    : `url(#${id + index})`
              }
              fillOpacity={opacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeOpacity={strokeOpacity}
              strokeLinecap={round ? "round" : undefined}
            />
          );
          if (!move) return path;
          return (
            <G key={index} transform={`translate(${move[0]} ${move[1]}) scale(${scale ?? 1})`}>
              {path}
            </G>
          );
        }
        if (part.kind === "glow") {
          const { x, y, rx, ry } = part;
          return (
            <G key={index} transform={`translate(${x} ${y}) scale(${rx / 100} ${ry / 100})`}>
              <Circle r={100} fill={`url(#${id + index})`} />
            </G>
          );
        }
        if (part.kind === "photo") {
          return (
            <Image
              key={index}
              href={{ uri: part.path }}
              x={part.x}
              y={part.y}
              width={part.size}
              height={part.size}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${id + index})`}
            />
          );
        }
        return (
          <Text
            key={index}
            {...placed(part)}
            y={part.y}
            fill={part.color}
            fillOpacity={part.opacity}
            fontFamily={part.font === "icons" ? EVENT_ICON_FONT : part.font}
            fontSize={part.size}
            letterSpacing={part.spacing}
          >
            {part.text}
          </Text>
        );
      })}
    </Svg>
  );
}
