import { useEffect, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { ease, part } from "@/features/auth/getting-in/motion";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

import { comingTime } from "./coming-up";
import {
  CELL,
  CENTER,
  hitTest,
  placed,
  REST,
  SIDES,
  squeeze,
  TILT,
  TOP,
  type Hit,
  type Plane,
} from "./cube-planes";
import {
  CUBE_BOX,
  FLAT,
  FLAT_BLUE,
  FLAT_JOIN,
  FLAT_PERSON,
  FLAT_TOP_BLUE,
  FLAT_TOP_WHITE,
  FLAT_WHITE,
  FLAT_YOU,
} from "./cube-shapes";
import { CubeStrip, LooseArt, ROOM, type FlatSticker } from "./cube-strip";
import { NOBODY, PLAIN, type CubeMe, type CubeMiddle, type CubePerson } from "./people-cube";

// People fill the front first, then the side you see, then the two behind.
const FRONT = 3;
const ORDER = [3, 2, 1, 0];
const MIDDLE = 4;
const LAYERS = [2, 1, 0];

const PER_POINT = 0.62;
// How quickly each layer follows, in seconds: the top one first. Closer behind while a finger leads.
const FOLLOW = [0.11, 0.15, 0.19];
const FOLLOW_FINGER = [0.03, 0.055, 0.085];
// Seconds before it turns back by itself.
const STAYS = 4;
const NAME_MS = 1900;
const NAME_IN_MS = 200;
const NAME_OUT_MS = 165;
const LIFT = 0.26;
const EDGE = 12;

// `angle`: how the cube stood, `left`: where it starts on the screen.
type Named = Hit & { name: string; angle: number; left: number };

// One flat piece of the cube, `width` by `height` before it is put in its place.
function Flat({
  plane,
  out,
  row = 0,
  column = 0,
  layer,
  angles,
  tilt,
  scale,
  width,
  height,
  lift,
  fades = false,
  shaded = false,
  children,
}: {
  plane: Plane;
  out: number;
  row?: number;
  column?: number;
  layer: number;
  angles: SharedValue<number[]>;
  tilt: SharedValue<number>;
  scale: number;
  width: number;
  height: number;
  // Comes off the cube by this much, 0 to 1.
  lift?: SharedValue<number>;
  // Shows only as far as it is lifted.
  fades?: boolean;
  shaded?: boolean;
  children?: ReactNode;
}) {
  const outer = useAnimatedStyle(() => {
    const up = lift && !fades ? lift.get() : 0;
    const spot = { out: out + up * LIFT, column, row };
    const place = placed(plane, spot, angles.get()[layer], tilt.get());
    const { last, scaleX, scaleY } = squeeze(place);
    const grow = 1 + 0.05 * up;
    const seen = !lift ? 1 : fades ? lift.get() * 0.42 : Math.min(1, lift.get() * 3);
    return {
      opacity: place.shown ? seen : 0,
      transform: [
        { translateX: place.x * CELL * scale },
        { translateY: place.y * CELL * scale },
        { rotate: last + "rad" },
        { scaleX: scaleX * grow },
        { scaleY: scaleY * grow },
      ],
    };
  });
  const inner = useAnimatedStyle(() => {
    const place = placed(plane, { out, column, row }, angles.get()[layer], tilt.get());
    return { transform: [{ rotate: squeeze(place).first + "rad" }] };
  });
  const shade = useAnimatedStyle(() => ({
    opacity:
      FLAT.shade.most * placed(plane, { out, column, row }, angles.get()[layer], tilt.get()).shade,
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: CENTER.x * scale - width / 2,
          top: CENTER.y * scale - height / 2,
          width,
          height,
        },
        outer,
      ]}
    >
      <Animated.View style={[{ width, height }, inner]}>
        {children}
        {shaded ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                left: (ROOM - 0.5) * scale,
                top: (ROOM - 0.5) * scale,
                right: (ROOM - 0.5) * scale,
                bottom: (ROOM - 0.5) * scale,
                backgroundColor: FLAT.shade.color,
              },
              shade,
            ]}
          />
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

// The logo as a cube: how it stands when Home comes up, on the two sides that are in front then.
const LOGO_REST = 45;
const LOGO_TILT = 35.264;
const LOGO_SIDES = ["wwwbbwbbw", "wwwwbbwbb"].map((side) =>
  Array.from(side, (one): FlatSticker => ({
    kind: "plain",
    tone: one === "w" ? FLAT_WHITE : FLAT_BLUE,
  })),
);
const LOGO_TOP = Array.from("bbwbbbwbb", (one): FlatSticker => ({
  kind: "plain",
  tone: one === "w" ? FLAT_TOP_WHITE : FLAT_TOP_BLUE,
}));

// What is on each of the four sides, row by row.
function sidesOf(people: CubePerson[] | null, middle: CubeMiddle, me: CubeMe): FlatSticker[][] {
  const waiting = people === null ? null : [...people];
  const sides: FlatSticker[][] = [[], [], [], []];
  ORDER.forEach((side, turn) => {
    for (let index = 0; index < 9; index++) {
      const front = side === FRONT;
      sides[side].push(stickerOf(index, front, turn));
    }
  });
  return sides;

  function stickerOf(index: number, front: boolean, turn: number): FlatSticker {
    if (front && index === MIDDLE && middle === "join") return { kind: "join", tone: FLAT_JOIN };
    if (waiting === null) {
      const white = PLAIN[turn % 2 === 0 ? "front" : "right"][index] === "w";
      return { kind: "plain", tone: white ? FLAT_WHITE : FLAT_BLUE };
    }
    if (front && index === MIDDLE && middle === "you") {
      return { kind: "letters", name: me.name, tone: FLAT_YOU, path: me.path };
    }
    const person = waiting.shift();
    if (!person) return { kind: "empty", person: front };
    // Each row starts one shade further, so no two neighbours are the same.
    const tone = FLAT_PERSON[turn % 2][(index + Math.floor(index / 3)) % 3];
    return { kind: "letters", name: person.name, tone, path: person.path };
  }
}

function spoken(people: CubePerson[] | null): string | null {
  if (!people || people.length === 0) return null;
  const names = people.slice(0, 5).map(({ name }) => name);
  const more = people.length - names.length;
  return "On the cube: " + names.join(", ") + (more > 0 ? " and " + more + " more" : "");
}

// The cube on the stage. Drag it sideways to see who is on the other sides; it turns back by itself. Tap
// someone for the name, or the orange place to join.
export function TurningCube({
  height,
  people,
  middle,
  me = NOBODY,
  onJoin,
  arriving = false,
}: {
  height: number;
  // Null without an account: a cube with colors only.
  people: CubePerson[] | null;
  middle: CubeMiddle;
  me?: CubeMe;
  onJoin?: () => void;
  // Home comes up: it starts as the logo and turns into its place.
  arriving?: boolean;
}) {
  const scale = height / CUBE_BOX.height;
  const window = useWindowDimensions();
  const calm = useReducedMotion();
  const sides = useMemo(() => sidesOf(people, middle, me), [people, middle, me]);
  const topRow = useMemo(
    () =>
      Array.from({ length: 9 }, (_, index): FlatSticker => {
        const white = people === null && PLAIN.top[index] === "w";
        return { kind: "plain", tone: white ? FLAT_TOP_WHITE : FLAT_TOP_BLUE };
      }),
    [people],
  );

  // Where it should be, and where each layer is.
  const target = useSharedValue(REST);
  const angles = useSharedValue([REST, REST, REST]);
  const tilt = useSharedValue(TILT);
  useAnimatedReaction(
    () => (arriving ? comingTime.get() : null),
    (time, before) => {
      if (time === null) {
        if (before === null) return;
        tilt.set(TILT);
        angles.set([REST, REST, REST]);
        return;
      }
      tilt.set(LOGO_TILT + (TILT - LOGO_TILT) * ease.move(part(time, 0.84, 2.1)));
      angles.set(
        [0, 1, 2].map(
          (layer) =>
            LOGO_REST +
            (REST - LOGO_REST) * ease.move(part(time, 0.8 + 0.07 * layer, 2.24 + 0.09 * layer)),
        ),
      );
    },
  );
  const logoTop = useAnimatedStyle(() => ({
    opacity: 1 - ease.fade(part(comingTime.get(), 1.1, 1.8)),
  }));
  const held = useSharedValue(false);
  const from = useSharedValue(REST);
  const idle = useSharedValue(0);

  const [named, setNamed] = useState<Named | null>(null);
  const [labelWidth, setLabelWidth] = useState(0);
  const lift = useSharedValue(0);

  const [moving, setMoving] = useState(false);
  // Runs only while something moves or waits to turn back.
  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    // After a pause the first frame may be a long one.
    const passed = Math.min(timeSincePreviousFrame ?? 16, 50) / 1000;
    if (!held.get()) {
      idle.set(idle.get() + passed);
      if (idle.get() > STAYS) target.set(REST + 360 * Math.round((target.get() - REST) / 360));
    }
    const speeds = held.get() ? FOLLOW_FINGER : FOLLOW;
    const goal = target.get();
    let still = true;
    const next = angles.get().map((angle, layer) => {
      const left = goal - angle;
      if (Math.abs(left) <= 0.03) return goal;
      still = false;
      return calm && !held.get() ? goal : angle + left * (1 - Math.exp(-passed / speeds[layer]));
    });
    if (!still) angles.set(next);
    else if (!held.get() && (goal - REST) % 360 === 0) {
      target.set(REST);
      angles.set([REST, REST, REST]);
      scheduleOnRN(setMoving, false);
    }
  }, false);
  useEffect(() => frames.setActive(moving), [frames, moving]);

  const wake = () => {
    setNamed(null);
    setMoving(true);
  };

  function tapped(hit: Hit | null, left: number) {
    idle.set(0);
    const index = hit ? hit.layer * 3 + hit.column : -1;
    const sticker = hit ? sides[hit.side][index] : undefined;
    if (hit === null || sticker === undefined) return setNamed(null);
    if (sticker.kind === "join") {
      setNamed(null);
      onJoin?.();
      return;
    }
    if (sticker.kind !== "letters") return setNamed(null);
    const own = hit.side === FRONT && index === MIDDLE && middle === "you";
    const again =
      named?.side === hit.side && named.layer === hit.layer && named.column === hit.column;
    const angle = REST + 90 * Math.round((target.get() - REST) / 90);
    setNamed(again ? null : { ...hit, name: own ? "You" : sticker.name, angle, left });
  }

  useEffect(() => {
    if (named === null) return;
    lift.set(0);
    lift.set(withTiming(1, { duration: NAME_IN_MS, easing: curves.fade }));
    const down = setTimeout(
      () => lift.set(withTiming(0, { duration: NAME_OUT_MS, easing: curves.fade })),
      NAME_MS,
    );
    const gone = setTimeout(() => setNamed(null), NAME_MS + NAME_OUT_MS);
    return () => {
      clearTimeout(down);
      clearTimeout(gone);
    };
  }, [lift, named]);

  const pan = Gesture.Pan()
    // Up and down stays with the page.
    .activeOffsetX([-6, 6])
    .failOffsetY([-8, 8])
    .onStart(() => {
      lift.set(0);
      held.set(true);
      from.set(target.get());
      scheduleOnRN(wake);
    })
    .onUpdate(({ translationX }) => {
      target.set(from.get() + PER_POINT * translationX);
    })
    .onFinalize(({ velocityX }) => {
      if (!held.get()) return;
      held.set(false);
      idle.set(0);
      // It comes to rest on a side, one further than before at most.
      const goal = Math.round((target.get() + velocityX * PER_POINT * 0.16 - REST) / 90);
      const before = Math.round((from.get() - REST) / 90);
      target.set(REST + 90 * Math.max(before - 1, Math.min(before + 1, goal)));
    });
  const tap = Gesture.Tap()
    .maxDistance(8)
    .onEnd(({ x, y, absoluteX }) => {
      const unit = CELL * scale;
      const hit = hitTest(
        (x - CENTER.x * scale) / unit,
        (y - CENTER.y * scale) / unit,
        angles.get(),
      );
      // Here, before the next name is drawn: it would flash with what the last one left.
      lift.set(0);
      scheduleOnRN(tapped, hit, absoluteX - x);
    });

  const label = useAnimatedStyle(() => ({
    opacity: lift.get(),
    transform: [{ translateY: calm ? 0 : -6 * lift.get() }],
  }));

  const stripWidth = (3 * CELL + 2 * ROOM) * scale;
  const stripHeight = (CELL + 2 * ROOM) * scale;
  const loose = (FLAT.sticker.size + 2 * ROOM) * scale;
  const common = { angles, tilt, scale };

  // The name stands above the sticker, inside the screen.
  const spotOf = (hit: Named) => {
    const spot = placed(
      SIDES[hit.side],
      { out: 1.5, column: hit.column - 1, row: hit.layer - 1 },
      hit.angle,
    );
    const middleX = hit.left + (CENTER.x + spot.x * CELL) * scale;
    const half = labelWidth / 2;
    const x = Math.max(EDGE + half, Math.min(window.width - EDGE - half, middleX));
    return {
      left: x - half - hit.left,
      top: (CENTER.y + (spot.y - 0.42) * CELL) * scale - 36 - 7,
    };
  };

  const said = spoken(people);
  return (
    // Its own size: by itself it takes all the height there is.
    <GestureHandlerRootView style={{ width: CUBE_BOX.width * scale, height }}>
      <GestureDetector gesture={Gesture.Race(pan, tap)} touchAction="pan-y">
        <View
          accessible={said !== null}
          accessibilityRole={said === null ? undefined : "image"}
          accessibilityLabel={said ?? undefined}
          importantForAccessibility={said === null ? "no-hide-descendants" : "yes"}
          // Android would leave out a view that only holds others.
          collapsable={false}
          className="web:cursor-grab web:select-none"
          style={{ width: CUBE_BOX.width * scale, height }}
        >
          {LAYERS.map((layer) => [
            layer > 0 ? (
              // Seen only while the layers above it are turned further.
              <Flat
                key={"cap" + layer}
                {...common}
                plane={TOP}
                out={1.5 - layer}
                layer={layer}
                width={2.98 * CELL * scale}
                height={2.98 * CELL * scale}
              >
                <View className="flex-1" style={{ backgroundColor: FLAT.side.gap }} />
              </Flat>
            ) : null,
            ...SIDES.map((plane, side) => (
              <Flat
                key={side + "-" + layer}
                {...common}
                plane={plane}
                out={1.5}
                row={layer - 1}
                layer={layer}
                width={stripWidth}
                height={stripHeight}
                shaded
              >
                <CubeStrip
                  stickers={(arriving && side < 2 ? LOGO_SIDES : sides)[side].slice(
                    layer * 3,
                    layer * 3 + 3,
                  )}
                  scale={scale}
                  glow={side === FRONT && middle === "join" ? 1 - layer : undefined}
                />
              </Flat>
            )),
          ])}
          <Flat {...common} plane={TOP} out={1.5} layer={0} width={stripWidth} height={stripWidth}>
            <CubeStrip top stickers={topRow} scale={scale} />
            {arriving ? (
              <Animated.View style={[StyleSheet.absoluteFill, logoTop]}>
                <CubeStrip top stickers={LOGO_TOP} scale={scale} />
              </Animated.View>
            ) : null}
          </Flat>
          {named
            ? [true, false].map((shadow) => (
                <Flat
                  key={[named.side, named.layer, named.column, shadow].join("-")}
                  {...common}
                  plane={SIDES[named.side]}
                  out={1.5}
                  column={named.column - 1}
                  row={named.layer - 1}
                  layer={named.layer}
                  width={loose}
                  height={loose}
                  lift={lift}
                  fades={shadow}
                >
                  {shadow ? (
                    <View
                      className="flex-1"
                      style={{
                        margin: ROOM * scale,
                        borderRadius: FLAT.sticker.corner * scale,
                        backgroundColor: FLAT.shadow,
                      }}
                    />
                  ) : (
                    <LooseArt
                      sticker={sides[named.side][named.layer * 3 + named.column]}
                      scale={scale}
                    />
                  )}
                </Flat>
              ))
            : null}
          {named ? (
            <Animated.View
              pointerEvents="none"
              style={[{ position: "absolute", zIndex: 2, ...spotOf(named) }, label]}
            >
              <View
                // Moved, it is rounded to a width up to a pixel different. Following that never ends:
                // the name shakes.
                onLayout={({ nativeEvent: { layout } }) =>
                  setLabelWidth((now) => (Math.abs(now - layout.width) < 1 ? now : layout.width))
                }
                className="h-9 justify-center rounded-full bg-card px-[14.5px]"
                style={{ boxShadow: "0px 8px 22px rgba(6, 14, 62, 0.34)", maxWidth: 260 }}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  textBreakStrategy="simple"
                  className="type-label-control px-0.5"
                  style={{ color: colors.ink }}
                >
                  {named.name}
                </Text>
              </View>
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}
