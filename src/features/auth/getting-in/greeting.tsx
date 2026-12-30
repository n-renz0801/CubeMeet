import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";

import { LogoMark } from "@/components/ui/logo-mark";
import { Title } from "@/components/ui/title";

import { MAX_FONT, type Layout } from "./layout";
import { MorphCube } from "./morph-cube";
import { BOX, LOGO_UP, LOGO_WIDTH, MORPH } from "./morph-shapes";
import { between, ease, OUTRO, part } from "./motion";

const LOGO_SHAPE = 83 / 92;

// The box of the cube that becomes a logo of this height, and how far its middle is below the logo's.
export function boxOf(logoHeight: number) {
  const size = ((logoHeight * LOGO_SHAPE) / LOGO_WIDTH) * BOX;
  return { size, down: (LOGO_UP * size) / BOX };
}

// 1.6 "Nice to meet you", after the right code: the cube of the code goes to the middle, becomes the
// logo, and the name stands under it. `time` counts through OUTRO.
export function Greeting({
  layout,
  name,
  time,
  from,
  still,
}: {
  layout: Layout;
  name: string;
  time: SharedValue<number>;
  // The cube of the code: its middle and the size of its box.
  from: { y: number; size: number };
  // Nothing moves, the steps fade.
  still: boolean;
}) {
  const { hello, tall, width } = layout;
  const { size, down } = boxOf(hello.logo);
  const morph = useDerivedValue(() => time.get() + MORPH.cube - OUTRO.solved);

  const flying = useAnimatedStyle(() => {
    const share = ease.move(part(time.get(), 0.12, 1.1));
    return {
      opacity: time.get() > 0 ? 1 : 0,
      transform: [
        { translateY: between(from.y, hello.logoY + down, share) - size / 2 },
        { scale: Math.pow(from.size / size, 1 - share) },
      ],
    };
  });
  const fading = useAnimatedStyle(() => ({
    opacity: ease.fade(part(time.get(), 0.35, 0.9)),
  }));

  return (
    <View pointerEvents="none" className="absolute inset-0">
      {still ? (
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              right: 0,
              top: hello.logoY - hello.logo / 2,
              alignItems: "center",
            },
            fading,
          ]}
        >
          <LogoMark size={hello.logo} on="blue" full />
        </Animated.View>
      ) : (
        <Animated.View style={[{ position: "absolute", top: 0, left: (width - size) / 2 }, flying]}>
          <MorphCube size={size} time={morph} />
        </Animated.View>
      )}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`Nice to meet you, ${name}`}
        className="absolute"
        style={{ top: hello.leadY, left: layout.left, width: layout.inner }}
      >
        <Line time={time} from={1.48} length={0.7} still={still}>
          <Title
            kind="intro-lead"
            accessibilityRole="none"
            maxFontSizeMultiplier={MAX_FONT}
            textBreakStrategy="simple"
            className="text-center text-on-stage"
          >
            Nice to meet you,
          </Title>
        </Line>
        <Line time={time} from={1.7} length={0.75} still={still}>
          <Title
            kind={tall ? "intro" : "intro-small"}
            accessibilityRole="none"
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            maxFontSizeMultiplier={MAX_FONT}
            className="text-center text-on-primary web:[overflow-wrap:anywhere] web:[text-wrap:balance]"
          >
            {name}
          </Title>
        </Line>
      </View>
    </View>
  );
}

function Line({
  time,
  from,
  length,
  still,
  children,
}: {
  time: SharedValue<number>;
  from: number;
  length: number;
  still: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const now = time.get();
    const start = still ? 0.5 : from;
    const here = ease.fade(part(now, start, start + (still ? 0.55 : length * 0.85)));
    return {
      opacity: here * (1 - ease.fade(part(now, OUTRO.home, OUTRO.end))),
      transform: [
        { translateY: still ? 0 : 12 * (1 - ease.enter(part(now, start, start + length))) },
      ],
    };
  });
  // Room for the letters that hang below the line: Android cuts them off while it fades.
  return (
    <Animated.View style={[{ paddingBottom: 16, marginBottom: -16 }, style]}>
      {children}
    </Animated.View>
  );
}
