import { usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { BackHandler, StyleSheet } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaFrame } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useSession } from "@/features/auth/auth-provider";
import { boxOf } from "@/features/auth/getting-in/greeting";
import { MorphCube } from "@/features/auth/getting-in/morph-cube";
import { MORPH } from "@/features/auth/getting-in/morph-shapes";
import { ease, part } from "@/features/auth/getting-in/motion";
import { curves } from "@/theme/motion";

import { ComingBehind, flown, LOGO_CELL } from "./arriving-cube";
import {
  cameUp,
  COMING_LENGTH,
  comingTime,
  fadeComing,
  openAsIs,
  openInto,
  OPENING,
  useComing,
  useOpened,
  type Coming,
} from "./coming-up";

// Home is slower than this: it is shown as it is.
const LONGEST_WAIT = 8000;
const LONGEST_OPENING = 3000;
// The saved log-in could not be read by then: the splash goes.
const LONGEST_SPLASH = 2500;
// The height of the logo on the splash (imageWidth in app.json; the picture is a square it fills).
const SPLASH_LOGO = 120;

// Keeps the splash until it is known who is there. For someone who is logged in Home then comes up out
// of its logo. A visitor, another page and reduced motion: the splash only goes.
export function Opening() {
  const opened = useOpened();
  const path = usePathname();
  const { session, isLoading } = useSession();
  const still = useReducedMotion();
  const { width, height } = useSafeAreaFrame();

  useEffect(() => {
    if (opened) {
      void SplashScreen.hideAsync();
      return;
    }
    const timer = setTimeout(openAsIs, LONGEST_SPLASH);
    return () => clearTimeout(timer);
  }, [opened]);

  useEffect(() => {
    if (opened || isLoading) return;
    if (session === null || path !== "/" || still) {
      openAsIs();
      return;
    }
    const { size, down } = boxOf(SPLASH_LOGO);
    openInto({ x: width / 2, y: height / 2 + down, size, light: null });
  }, [opened, isLoading, session, path, still, width, height]);

  return null;
}

// The logo that opens into a cube again, over all pages. It stays while the page under it changes.
export function ComingUp() {
  const coming = useComing();
  return coming ? <Logo {...coming} /> : null;
}

// It also keeps every tap.
function Logo({ from, step, to, opening }: Coming) {
  const gone = useSharedValue(0);

  useEffect(() => {
    if (step === "waits") {
      const timer = setTimeout(fadeComing, opening ? LONGEST_OPENING : LONGEST_WAIT);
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
    const speed = opening ? OPENING.speed : 1;
    comingTime.set(
      withDelay(
        opening ? OPENING.rest * 1000 : 0,
        withTiming(
          COMING_LENGTH,
          { duration: (COMING_LENGTH * 1000) / speed, easing: Easing.linear },
          end,
        ),
      ),
    );
  }, [step, gone, opening]);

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
    <Animated.View needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, whole]}>
      {plays ? null : <ComingBehind from={from} still />}
      <Animated.View
        needsOffscreenAlphaCompositing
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
