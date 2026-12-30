import { useEffect } from "react";
import { BackHandler, StyleSheet } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { MorphCube } from "@/features/auth/getting-in/morph-cube";
import { MORPH } from "@/features/auth/getting-in/morph-shapes";
import { ease, part } from "@/features/auth/getting-in/motion";
import { curves } from "@/theme/motion";

import { ComingBehind, flown, LOGO_CELL } from "./arriving-cube";
import { cameUp, COMING_LENGTH, comingTime, fadeComing, useComing, type Coming } from "./coming-up";

// Home is slower than this: it is shown as it is.
const LONGEST_WAIT = 8000;

// The logo that opens into a cube again, over all pages. It stays while the page under it changes.
export function ComingUp() {
  const coming = useComing();
  return coming ? <Logo {...coming} /> : null;
}

// It also keeps every tap.
function Logo({ from, step, to }: Coming) {
  const gone = useSharedValue(0);

  useEffect(() => {
    if (step === "waits") {
      const timer = setTimeout(fadeComing, LONGEST_WAIT);
      return () => clearTimeout(timer);
    }
    const end = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(cameUp);
    };
    if (step === "fades") {
      gone.set(
        withTiming(
          1,
          { duration: 420, easing: curves.fade, reduceMotion: ReduceMotion.Never },
          end,
        ),
      );
      return;
    }
    comingTime.set(
      withTiming(COMING_LENGTH, { duration: COMING_LENGTH * 1000, easing: Easing.linear }, end),
    );
  }, [step, gone]);

  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => back.remove();
  }, []);

  // Before it plays, and when it only fades, it is the logo as it was.
  const plays = step === "plays";
  const time = useDerivedValue(() =>
    plays
      ? MORPH.logo - (MORPH.logo - MORPH.cube) * ease.fade(part(comingTime.get(), 0.05, 0.72))
      : MORPH.logo,
  );
  const shade = useDerivedValue(() => 1 - ease.fade(part(comingTime.get(), 0.36, 0.8)));
  const flying = useAnimatedStyle(() => {
    if (!plays || to === null) {
      return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    }
    const now = comingTime.get();
    const share = flown(now);
    return {
      opacity: 1 - ease.fade(part(now, 0.8, 0.86)),
      transform: [
        { translateX: (to.x - from.x) * share },
        { translateY: (to.y - from.y) * share },
        { scale: Math.pow(to.cell / (from.size * LOGO_CELL), share) },
      ],
    };
  });
  const whole = useAnimatedStyle(() => ({ opacity: 1 - gone.get() }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, whole]}>
      {plays ? null : <ComingBehind from={from} still />}
      <Animated.View
        style={[
          { position: "absolute", left: from.x - from.size / 2, top: from.y - from.size / 2 },
          flying,
        ]}
      >
        <MorphCube calm size={from.size} time={time} shade={shade} />
      </Animated.View>
    </Animated.View>
  );
}
