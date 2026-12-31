import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { curves, times } from "@/theme/motion";

// Comes up a little while it fades in. Only on a phone: the web would lift a block that starts from
// values of its own out of the page for good, so there it just fades.
export const arriving =
  Platform.OS === "web"
    ? FadeIn.duration(times.arrive).easing(curves.fade)
    : FadeInDown.duration(times.arrive)
        .easing(curves.enter)
        .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] });

const gliding = LinearTransition.duration(times.arrive).easing(curves.move);
// Moves to its new place, and takes its new size. Not with less motion: Reanimated would then leave it
// at its old place and size.
export function useGliding() {
  return useReducedMotion() ? undefined : gliding;
}
// The same for what has words in it. The web would stretch them on the way.
export function useGrowing() {
  const glide = useGliding();
  return Platform.OS === "web" ? undefined : glide;
}

type RowProps = { comes: boolean; style: ViewStyle; children: ReactNode };

function PhoneRow({ comes, style, children }: RowProps) {
  return (
    <Animated.View entering={comes ? arriving : undefined} style={style}>
      {children}
    </Animated.View>
  );
}

// A browser starts `entering` again when a row gets another place, so here it fades in by itself.
function WebRow({ comes, style, children }: RowProps) {
  const shown = useSharedValue(comes ? 0 : 1);
  useEffect(() => {
    shown.set(withTiming(1, { duration: times.arrive, easing: curves.fade }));
  }, [shown]);
  const look = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

// A row of a long list.
export const ArrivingRow = Platform.OS === "web" ? WebRow : PhoneRow;

// What is around it is just coming in, and all that is in it with it.
export const ComingContext = createContext(false);

// Off inside a tab that is not the open one: it loads there too, but nobody sees it.
export const OnScreenContext = createContext(true);

// How many loading states are on the screen.
let waiting = 0;
export const isLoading = () => waiting > 0;

// For the parts that stand in while something loads.
export function useCountAsLoading() {
  const seen = use(OnScreenContext);
  useEffect(() => {
    if (!seen) return undefined;
    waiting += 1;
    return () => {
      waiting -= 1;
    };
  }, [seen]);
}

// Around what takes the place of a loading state: it fades in there. What is there from the start does
// not move, because the page itself is just coming in.
export function Arrive({
  children,
  always = false,
  style,
}: {
  children: ReactNode;
  // Also without a loading state before it (another part of a page).
  always?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const already = use(ComingContext);
  const [moves] = useState(() => !already && (always || isLoading()));
  const [coming, setComing] = useState(moves);
  useEffect(() => {
    if (!coming) return;
    const timer = setTimeout(() => setComing(false), times.arrive);
    return () => clearTimeout(timer);
  }, [coming]);
  return (
    <Animated.View entering={moves ? arriving : undefined} style={style}>
      <ComingContext value={already || coming}>{children}</ComingContext>
    </Animated.View>
  );
}
