import { memo, useId, useMemo, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";
import Svg, {
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { colors } from "@/theme/colors";

import { ARM, CUBE_CUT, CUBE_PLASTIC, CUBE_STICKER, type CubeSide } from "./drawings";
import {
  BOX,
  MORPH,
  SOLVED,
  armShapes,
  headShape,
  isCovered,
  jolt,
  lifted,
  middleOf,
  offsetOf,
  rounded,
  seen,
  sideOf,
  turned,
  waveAt,
  type Axis,
  type Point,
  type Sticker,
  type Vector,
} from "./morph-shapes";
import { ease, part } from "./motion";

const VIEW_BOX = "-140 -140 280 280";
const SIDES: CubeSide[] = ["top", "left", "right"];
const AXES: Record<CubeSide, [number, number]> = { top: [0, 1], left: [0, 2], right: [1, 2] };
const QUARTER = Math.PI / 2;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

// The web takes a matrix as words.
function asMatrix(matrix: number[]): Record<string, unknown> {
  "worklet";
  return Platform.OS === "web" ? { transform: `matrix(${matrix.join(" ")})` } : { matrix };
}

function Shades({ id }: { id: string }) {
  return (
    <Defs>
      {SIDES.flatMap((side) => {
        const { from, to, fill, white } = CUBE_STICKER[side];
        return [fill, white].map((pair, index) => (
          <LinearGradient
            key={side + index}
            id={id + side + index}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={pair[0]} />
            <Stop offset={1} stopColor={pair[1]} />
          </LinearGradient>
        ));
      })}
    </Defs>
  );
}

function Stickers({
  stickers,
  id,
  paint,
}: {
  stickers: Sticker[];
  id: string;
  // The colors of another side, for a side that is about to turn there.
  paint?: CubeSide;
}) {
  return stickers.map((sticker, index) => {
    const side = sideOf(sticker.normal);
    if (side === null) return null;
    const [x, y] = offsetOf(side, sticker.middle);
    const { from, to } = CUBE_STICKER[side];
    const name = `${id}${index}`;
    if (paint === undefined || paint === side) {
      return (
        <Path
          key={index}
          d={CUBE_STICKER[side].d}
          transform={`translate(${x} ${y})`}
          fill={`url(#${id}${side}${sticker.white ? 1 : 0})`}
        />
      );
    }
    const pair = sticker.white ? CUBE_STICKER[paint].white : CUBE_STICKER[paint].fill;
    return (
      <G key={index}>
        <Defs>
          <LinearGradient
            id={name}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={pair[0]} />
            <Stop offset={1} stopColor={pair[1]} />
          </LinearGradient>
        </Defs>
        <Path d={CUBE_STICKER[side].d} transform={`translate(${x} ${y})`} fill={`url(#${name})`} />
      </G>
    );
  });
}

// One plane of the dark plastic. `low` and `high` are two corners of the part of the cube it belongs to.
function plasticOf(side: CubeSide, low: Vector, high: Vector): string {
  const own = side === "top" ? 2 : side === "left" ? 1 : 0;
  const [a, b] = AXES[side];
  const spot = (first: number, second: number): Point => {
    const point: Vector = [0, 0, 0];
    point[own] = high[own];
    point[a] = first;
    point[b] = second;
    return seen(point);
  };
  return rounded(
    [spot(low[a], low[b]), spot(high[a], low[b]), spot(high[a], high[b]), spot(low[a], high[b])],
    [6, 6, 6, 6],
  );
}

const LOW: Vector = [-1.5, -1.5, -1.5];
const HIGH: Vector = [1.5, 1.5, 1.5];

function Plastic({
  side,
  low = LOW,
  high = HIGH,
  cut = false,
  paint = side,
  id,
}: {
  side: CubeSide;
  low?: Vector;
  high?: Vector;
  // The inside, seen while a layer turns.
  cut?: boolean;
  paint?: CubeSide;
  id: string;
}) {
  const corners = [low, high, [low[0], high[1], high[2]], [high[0], low[1], high[2]]] as Vector[];
  const points = corners.map(seen);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const pair = cut ? CUBE_CUT : CUBE_PLASTIC[paint];
  return (
    <G>
      <Defs>
        <LinearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={Math.min(...xs)}
          y1={Math.min(...ys)}
          x2={Math.max(...xs)}
          y2={Math.max(...ys)}
        >
          <Stop offset={0} stopColor={pair[0]} />
          <Stop offset={1} stopColor={pair[1]} />
        </LinearGradient>
      </Defs>
      <Path d={plasticOf(side, low, high)} fill={`url(#${id})`} />
    </G>
  );
}

function Drawing({ size, children }: { size: number; children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX}>
      {children}
    </Svg>
  );
}

// ---- A cube of which one layer turns ----

const onAxis = (axis: Axis, vector: Vector) => vector[axis === "x" ? 0 : 2];

// How a plane that was drawn at the angle `drawn` lies at another angle, as turn, stretch, turn: every
// phone can do those, a slant not.
function lay(axis: Axis, normal: Vector, angle: number, drawn: number) {
  "worklet";
  const own = normal[0] !== 0 ? 0 : normal[1] !== 0 ? 1 : 2;
  const first: Vector = own === 0 ? [0, 1, 0] : [1, 0, 0];
  const second: Vector = own === 2 ? [0, 1, 0] : [0, 0, 1];
  const [ax, ay] = seen(turned(first, axis, drawn));
  const [bx, by] = seen(turned(second, axis, drawn));
  const [cx, cy] = seen(turned(first, axis, angle));
  const [dx, dy] = seen(turned(second, axis, angle));
  const size = ax * by - ay * bx;
  // The way from the one to the other, row by row.
  const m = [
    (cx * by - dx * ay) / size,
    (dx * ax - cx * bx) / size,
    (cy * by - dy * ay) / size,
    (dy * ax - cy * bx) / size,
  ];
  const e = (m[0] + m[3]) / 2;
  const f = (m[0] - m[3]) / 2;
  const g = (m[2] + m[1]) / 2;
  const h = (m[2] - m[1]) / 2;
  const q = Math.hypot(e, h);
  const r = Math.hypot(f, g);
  const one = Math.atan2(g, f);
  const two = Math.atan2(h, e);
  const out: Vector = [normal[0] * 1.5, normal[1] * 1.5, normal[2] * 1.5];
  const [fromX, fromY] = seen(turned(out, axis, drawn));
  const [toX, toY] = seen(turned(out, axis, angle));
  const [nx, ny, nz] = turned(normal, axis, angle);
  return {
    shown: nx + ny + nz > 0.03,
    x: toX - (m[0] * fromX + m[1] * fromY),
    y: toY - (m[2] * fromX + m[3] * fromY),
    last: (two + one) / 2,
    first: (two - one) / 2,
    scaleX: q + r,
    scaleY: q - r,
    // How much it looks like each side of the drawing.
    toward: [nz * nz, ny * ny, nx * nx],
  };
}

function TurningPiece({
  axis,
  normal,
  drawn,
  angle,
  size,
  other,
  children,
  painted,
}: {
  axis: Axis;
  // At rest.
  normal: Vector;
  drawn: number;
  angle: SharedValue<number>;
  size: number;
  // The side whose light it takes on the way.
  other: CubeSide | null;
  children: ReactNode;
  painted: ReactNode;
}) {
  const scale = size / BOX;
  const outer = useAnimatedStyle(() => {
    const place = lay(axis, normal, angle.get(), drawn);
    return {
      opacity: place.shown ? 1 : 0,
      transform: [
        { translateX: place.x * scale },
        { translateY: place.y * scale },
        { rotate: place.last + "rad" },
        { scaleX: place.scaleX },
        { scaleY: place.scaleY },
        { rotate: place.first + "rad" },
      ],
    };
  });
  const light = useAnimatedStyle(() => {
    const { toward } = lay(axis, normal, angle.get(), drawn);
    return { opacity: other === null ? 0 : toward[other === "top" ? 0 : other === "left" ? 1 : 2] };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, outer]}>
      {children}
      {painted ? (
        <Animated.View style={[StyleSheet.absoluteFill, light]}>{painted}</Animated.View>
      ) : null}
    </Animated.View>
  );
}

const TurningLayer = memo(function TurningLayer({
  axis,
  stickers,
  angle,
  size,
  id,
}: {
  axis: Axis;
  // As they lie at the end of the turn.
  stickers: Sticker[];
  angle: SharedValue<number>;
  size: number;
  id: string;
}) {
  const own = axis === "x" ? 0 : 2;
  const turns = (sticker: Sticker) => onAxis(axis, sticker.middle) > 0.6;
  const rest = stickers.filter((sticker) => !turns(sticker));
  const cutHigh: Vector = [...HIGH];
  cutHigh[own] = 0.5;
  const cutLow: Vector = [...LOW];
  cutLow[own] = 0.5;
  const capSide: CubeSide = axis === "x" ? "right" : "top";

  const planes = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ].filter((normal) => normal[own] !== -1) as Vector[];

  return (
    <>
      <View style={StyleSheet.absoluteFill}>
        <Drawing size={size}>
          <Shades id={id} />
          {SIDES.map((side) => (
            <Plastic
              key={side}
              side={side}
              high={cutHigh}
              cut={side === capSide}
              id={id + "Rest" + side}
            />
          ))}
          <Stickers stickers={rest} id={id} />
        </Drawing>
      </View>
      {planes.map((normal, index) => {
        const cap = normal[own] === 1;
        const start = turned(normal, axis, -QUARTER);
        const drawn = sideOf(normal) !== null ? 0 : -QUARTER;
        const side = sideOf(drawn === 0 ? normal : start);
        // Looks away the whole time.
        if (side === null) return null;
        const last = sideOf(drawn === 0 ? start : normal);
        // It passes the side it does not end on.
        const other = cap ? null : (last ?? SIDES.find((one) => one !== side && one !== capSide)!);
        const mine = stickers
          .filter((sticker) => turns(sticker) && sticker.normal.every((n, i) => n === normal[i]))
          .map((sticker) =>
            drawn === 0
              ? sticker
              : {
                  ...sticker,
                  normal: turned(sticker.normal, axis, drawn),
                  middle: turned(sticker.middle, axis, drawn),
                },
          );
        const name = id + "Turn" + index;
        const draw = (paint: CubeSide) => (
          <Drawing size={size}>
            <Shades id={name + paint} />
            <Plastic side={side} low={cutLow} paint={paint} id={name + paint + "Plastic"} />
            <Stickers stickers={mine} id={name + paint} paint={paint} />
          </Drawing>
        );
        return (
          <TurningPiece
            key={index}
            axis={axis}
            normal={normal}
            drawn={drawn}
            angle={angle}
            size={size}
            other={other}
            painted={other ? draw(other) : null}
          >
            {draw(side)}
          </TurningPiece>
        );
      })}
    </>
  );
});

// ---- The solved cube, and what becomes of it ----

const WHITE_ONES = SOLVED.filter((sticker) => sticker.white && sideOf(sticker.normal) !== null);
const BLUE_ONES = SOLVED.filter((sticker) => !sticker.white && sideOf(sticker.normal) !== null);
// Three groups, because the jerk bends the two halves of the logo the other way.
const HALVES = [-1, 0, 1].map((half) =>
  BLUE_ONES.filter((sticker) => {
    const [x] = seen(sticker.middle);
    return half === 0 ? Math.abs(x) < 1 : x * half > 1;
  }),
);
// The light that runs over them when the hands meet, in rings around the hands.
const RINGS = [0, 1, 2, 3].map((ring) =>
  BLUE_ONES.filter((sticker) => {
    const [x, y] = seen(sticker.middle);
    return Math.min(3, Math.floor((Math.hypot(x, y - 33) - 15) / 32)) === ring;
  }),
);

function WhiteOne({
  sticker,
  size,
  time,
  scramble,
  id,
}: {
  sticker: Sticker;
  size: number;
  time: SharedValue<number>;
  scramble: boolean;
  id: string;
}) {
  const side = sideOf(sticker.normal) as CubeSide;
  const [x, y, z] = sticker.middle;
  const scale = size / BOX;
  const { d, from, to, white } = CUBE_STICKER[side];
  const [ownX, ownY] = middleOf(side);
  const [moveX, moveY] = offsetOf(side, sticker.middle);
  const [outX, outY] = seen(sticker.normal);
  const place = waveAt(sticker);
  const step = side === "left" ? x + 1 : y + 1;
  const row = z + 1;
  const room = 64;

  const style = useAnimatedStyle(() => {
    const now = time.get();
    const up = lifted(now, place);
    const gone =
      (scramble && now < MORPH.solved) ||
      (now > MORPH.cube && (side === "top" || isCovered(now, side === "left", step, row)));
    return {
      opacity: gone ? 0 : 1,
      transform: [
        { translateX: outX * 0.16 * up * scale },
        { translateY: outY * 0.16 * up * scale },
        { scale: 1 + 0.06 * up },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: (ownX + moveX + 140 - room / 2) * scale,
          top: (ownY + moveY + 140 - room / 2) * scale,
        },
        style,
      ]}
    >
      <Svg
        width={room * scale}
        height={room * scale}
        viewBox={`${ownX - room / 2} ${ownY - room / 2} ${room} ${room}`}
      >
        <Defs>
          <LinearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={white[0]} />
            <Stop offset={1} stopColor={white[1]} />
          </LinearGradient>
        </Defs>
        <Path d={d} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

function Half({
  half,
  time,
  calm,
  id,
}: {
  half: number;
  time: SharedValue<number>;
  calm: boolean;
  id: string;
}) {
  const props = useAnimatedProps(() => {
    const down = calm ? 0 : jolt(time.get(), MORPH.clasp + 0.03, 3.4);
    const slant = (-half * down) / 86.6;
    // Between the halves it only moves.
    const matrix = [1, slant, 0, 1, 0, half === 0 ? down * 0.83 : down];
    return asMatrix(matrix);
  });
  return (
    <AnimatedG animatedProps={props}>
      <Stickers stickers={HALVES[half + 1]} id={id} />
    </AnimatedG>
  );
}

function Ring({ ring, time }: { ring: number; time: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    const share = part(
      time.get(),
      MORPH.clasp + (15 + 32 * ring + 16) / 210,
      MORPH.clasp + 0.55 + (31 + 32 * ring) / 210,
    );
    return { fillOpacity: 0.3 * Math.pow(Math.sin(share * Math.PI), 2) };
  });
  return RINGS[ring].map((sticker, index) => {
    const side = sideOf(sticker.normal) as CubeSide;
    const [x, y] = offsetOf(side, sticker.middle);
    return (
      <G key={index} transform={`translate(${x} ${y})`}>
        <AnimatedPath d={CUBE_STICKER[side].d} fill={colors.onPrimary} animatedProps={props} />
      </G>
    );
  });
}

// Before and after the move nothing changes.
function during(time: number): number {
  "worklet";
  return Math.min(MORPH.end, Math.max(MORPH.cube, time));
}
function bent(time: number, half: number, calm: boolean) {
  "worklet";
  const down = calm ? 0 : jolt(time, MORPH.clasp + 0.03, 3.4);
  return asMatrix([1, (-half * down) / 86.6, 0, 1, 0, down]);
}

function Arms({ time, calm, id }: { time: SharedValue<number>; calm: boolean; id: string }) {
  // Each one reads the time itself: Reanimated does not see a shared value inside a function that is
  // called here, and then nothing moves.
  const left = useAnimatedProps(() => ({ d: armShapes(during(time.get())).left }));
  const right = useAnimatedProps(() => ({ d: armShapes(during(time.get())).right }));
  const hand = useAnimatedProps(() => ({ d: armShapes(during(time.get())).hand }));
  const headLeft = useAnimatedProps(() => ({ d: headShape(during(time.get()), "left", calm) }));
  const headRight = useAnimatedProps(() => ({ d: headShape(during(time.get()), "right", calm) }));
  const bentLeft = useAnimatedProps(() => bent(time.get(), -1, calm));
  const bentRight = useAnimatedProps(() => bent(time.get(), 1, calm));
  const start = armShapes(MORPH.cube);
  return (
    <>
      <Defs>
        {Object.entries(ARM).map(([name, { from, to, fill }]) => (
          <LinearGradient
            key={name}
            id={id + name}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={fill[0]} />
            <Stop offset={1} stopColor={fill[1]} />
          </LinearGradient>
        ))}
      </Defs>
      <AnimatedG animatedProps={bentRight}>
        <AnimatedPath d={start.right} animatedProps={right} fill={`url(#${id}right)`} />
        <AnimatedPath d={start.hand} animatedProps={hand} fill={`url(#${id}hand)`} />
      </AnimatedG>
      <AnimatedG animatedProps={bentLeft}>
        <AnimatedPath d={start.left} animatedProps={left} fill={`url(#${id}left)`} />
      </AnimatedG>
      <AnimatedPath
        d={headShape(MORPH.cube, "left", true)}
        animatedProps={headLeft}
        fill={`url(#${id}headLeft)`}
      />
      <AnimatedPath
        d={headShape(MORPH.cube, "right", true)}
        animatedProps={headRight}
        fill={`url(#${id}headRight)`}
      />
    </>
  );
}

// Still to turn: a quarter before the turn, nothing after it.
function useTurn(time: SharedValue<number>, [from, to]: readonly [number, number]) {
  return useDerivedValue(() => -QUARTER * (1 - ease.move(part(time.get(), from, to))));
}

// The cube that becomes the logo, in a box of `size`: `time` counts through MORPH. Counted back it is
// the logo that becomes a cube.
export const MorphCube = memo(function MorphCube({
  size,
  time,
  scramble = false,
  calm = false,
  shade,
}: {
  size: number;
  time: SharedValue<number>;
  // It comes in unsolved and turns two layers first. Without this it is solved from the start.
  scramble?: boolean;
  // Without the jerk of the hands.
  calm?: boolean;
  // How much of the shadow under it is left.
  shade?: SharedValue<number>;
}) {
  const id = "morph" + useId().replace(/[^\w]/g, "");
  // The turns taken back: first the right layer, then the upper one.
  const before = useMemo(
    () =>
      SOLVED.map((sticker): Sticker =>
        sticker.middle[0] > 0.6
          ? {
              ...sticker,
              normal: turned(sticker.normal, "x", -QUARTER).map(Math.round) as Vector,
              middle: turned(sticker.middle, "x", -QUARTER).map(
                (value) => Math.round(2 * value) / 2,
              ) as Vector,
            }
          : sticker,
      ),
    [],
  );

  const upper = useTurn(time, MORPH.upper);
  const right = useTurn(time, MORPH.right);

  const first = useAnimatedStyle(() => ({ opacity: time.get() < MORPH.right[0] ? 1 : 0 }));
  const second = useAnimatedStyle(() => {
    const now = time.get();
    return { opacity: now >= MORPH.right[0] && now < MORPH.solved ? 1 : 0 };
  });
  const plastic = useAnimatedStyle(() => {
    const now = time.get();
    return {
      opacity:
        scramble && now < MORPH.solved
          ? 0
          : 1 - ease.fade(part(now, MORPH.plastic[0], MORPH.plastic[1])),
    };
  });
  const solved = useAnimatedStyle(() => ({
    opacity: scramble && time.get() < MORPH.solved ? 0 : 1,
  }));
  const arms = useAnimatedStyle(() => ({ opacity: time.get() > MORPH.cube ? 1 : 0 }));
  const cube = useAnimatedStyle(() => {
    if (!scramble) return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] };
    const now = time.get();
    const come = ease.enter(part(now, 0.1, 0.95));
    return {
      opacity: ease.fade(part(now, 0.1, 0.65)),
      transform: [{ translateY: (12 * (1 - come) * size) / BOX }, { scale: 0.95 + 0.05 * come }],
    };
  });
  const ground = useAnimatedStyle(() => {
    const now = time.get();
    const here = scramble ? ease.fade(part(now, 0.1, 0.65)) : 1;
    const wide = scramble ? 68 + 18 * ease.enter(part(now, 0.1, 0.95)) : 86;
    return {
      opacity:
        here *
        (1 - ease.fade(part(now, MORPH.plastic[0], MORPH.plastic[1]))) *
        (shade ? shade.get() : 1),
      transform: [{ scale: wide / 86 }],
    };
  });

  const scale = size / BOX;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            left: 54 * scale,
            top: 225.2 * scale,
            width: 172 * scale,
            height: 51.6 * scale,
          },
          ground,
        ]}
      >
        <Svg width={172 * scale} height={51.6 * scale} viewBox="-86 85.2 172 51.6">
          <Defs>
            <RadialGradient
              id={id + "Shade"}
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
          </Defs>
          <Ellipse cx={0} cy={111} rx={86} ry={25.8} fill={`url(#${id}Shade)`} />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, cube]}>
        {scramble ? (
          <>
            <Animated.View style={[StyleSheet.absoluteFill, first]}>
              <TurningLayer axis="z" stickers={before} angle={upper} size={size} id={id + "One"} />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, second]}>
              <TurningLayer axis="x" stickers={SOLVED} angle={right} size={size} id={id + "Two"} />
            </Animated.View>
          </>
        ) : null}
        <Animated.View style={[StyleSheet.absoluteFill, plastic]}>
          <Drawing size={size}>
            {SIDES.map((side) => (
              <Plastic key={side} side={side} id={id + "Plastic" + side} />
            ))}
          </Drawing>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, solved]}>
          <Drawing size={size}>
            <Shades id={id} />
            {[-1, 0, 1].map((half) => (
              <Half key={half} half={half} time={time} calm={calm} id={id} />
            ))}
            {calm ? null : [0, 1, 2, 3].map((ring) => <Ring key={ring} ring={ring} time={time} />)}
          </Drawing>
        </Animated.View>
        {WHITE_ONES.map((sticker, index) => (
          <WhiteOne
            key={index}
            sticker={sticker}
            size={size}
            time={time}
            scramble={scramble}
            id={id + "White" + index}
          />
        ))}
        <Animated.View style={[StyleSheet.absoluteFill, arms]}>
          <Drawing size={size}>
            <Arms time={time} calm={calm} id={id + "Arm"} />
          </Drawing>
        </Animated.View>
      </Animated.View>
    </View>
  );
});
