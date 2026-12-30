import { useEffect, useId } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";

import {
  CUBE_BODY,
  CUBE_DIGITS,
  CUBE_STEP,
  CUBE_STICKER,
  CUBE_WHITE,
  type CubeSide,
} from "@/features/auth/getting-in/drawings";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

const SIDES: CubeSide[] = ["right", "left", "top"];
const THREE = [0, 1, 2];
const BOX = "-140 -140 280 280";

function place(side: CubeSide, column: number, row: number): [number, number] {
  const step = CUBE_STEP[side];
  return [step.column[0] * column + step.row[0] * row, step.column[1] * column + step.row[1] * row];
}

// The cube over the code: each digit turns one sticker white, and a wrong code turns them back.
export function CodeCube({ size, filled }: { size: number; filled: number }) {
  const name = "cube" + useId().replace(/[^\w]/g, "");
  return (
    <View pointerEvents="none" aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={BOX}>
        <Defs>
          <RadialGradient
            id={name + "Shade"}
            gradientUnits="userSpaceOnUse"
            cx={0}
            cy={0}
            r={86}
            gradientTransform="translate(0 111) scale(1 0.3)"
          >
            <Stop offset={0} stopColor={colors.stageDeep} stopOpacity={0.34} />
            <Stop offset={0.6} stopColor={colors.stageDeep} stopOpacity={0.136} />
            <Stop offset={1} stopColor={colors.stageDeep} stopOpacity={0} />
          </RadialGradient>
          {CUBE_BODY.map(({ from, to, fill }, index) => (
            <Light key={index} id={name + "Body" + index} from={from} to={to} fill={fill} />
          ))}
          {SIDES.map((side) => (
            <Light key={side} id={name + side} {...CUBE_STICKER[side]} />
          ))}
          {SIDES.map((side) => (
            <Light
              key={side + "White"}
              id={name + side + "White"}
              {...CUBE_STICKER[side]}
              fill={CUBE_STICKER[side].white}
            />
          ))}
        </Defs>
        <Ellipse cx={0} cy={111} rx={86} ry={25.8} fill={`url(#${name}Shade)`} />
        {CUBE_BODY.map(({ d }, index) => (
          <Path key={index} d={d} fill={`url(#${name}Body${index})`} />
        ))}
        {SIDES.flatMap((side) =>
          THREE.flatMap((column) =>
            THREE.map((row) => {
              const [x, y] = place(side, column, row);
              const key = `${side}${column}${row}`;
              return (
                <Path
                  key={key}
                  d={CUBE_STICKER[side].d}
                  transform={`translate(${x} ${y})`}
                  fill={`url(#${name}${side}${CUBE_WHITE.includes(key) ? "White" : ""})`}
                />
              );
            }),
          ),
        )}
      </Svg>
      {CUBE_DIGITS.map(({ side, column }, index) => (
        <WhiteSticker
          key={index}
          size={size}
          side={side}
          column={column}
          on={index < filled}
          id={name + "Digit" + index}
        />
      ))}
    </View>
  );
}

function Light({
  id,
  from,
  to,
  fill,
}: {
  id: string;
  from: [number, number];
  to: [number, number];
  fill: [string, string];
}) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
    >
      <Stop offset={0} stopColor={fill[0]} />
      <Stop offset={1} stopColor={fill[1]} />
    </LinearGradient>
  );
}

function WhiteSticker({
  size,
  side,
  column,
  on,
  id,
}: {
  size: number;
  side: CubeSide;
  column: number;
  on: boolean;
  id: string;
}) {
  const shown = useSharedValue(on ? 1 : 0);
  const pop = useSharedValue(1);

  useEffect(() => {
    shown.set(withTiming(on ? 1 : 0, { duration: on ? 340 : 400, easing: curves.fade }));
    if (on) {
      pop.set(
        withSequence(
          withTiming(1.12, { duration: 250, easing: curves.fade }),
          withTiming(1, { duration: 250, easing: curves.fade }),
        ),
      );
    }
  }, [on, shown, pop]);

  const { d, from, to, white } = CUBE_STICKER[side];
  const [x, y] = place(side, column, 2);
  // It grows around its own middle, not around the middle of the cube.
  const scale = size / 280;
  const awayX = ((from[0] + to[0]) / 2 + x) * scale;
  const awayY = ((from[1] + to[1]) / 2 + y) * scale;
  const style = useAnimatedStyle(() => {
    const grown = pop.get();
    return {
      opacity: shown.get(),
      transform: [
        { translateX: awayX * (1 - grown) },
        { translateY: awayY * (1 - grown) },
        { scale: grown },
      ],
    };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size} viewBox={BOX}>
        <Defs>
          <Light id={id} from={from} to={to} fill={white} />
        </Defs>
        <Path d={d} transform={`translate(${x} ${y})`} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}
