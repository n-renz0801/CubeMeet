import {
  memo,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaFrame } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { PresenceContext } from "@/components/ui/presence";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

// sheet: slides up from the bottom edge. card: comes up a little while it fades in. full: covers the
// whole screen and only fades.
type Kind = "sheet" | "card" | "full";

const TIMES: Record<Kind, { in: number; out: number }> = {
  sheet: times.sheet,
  card: times.card,
  full: { in: 200, out: 200 },
};
// How far a card comes up.
const RISE = 40;

// An iPhone shows a new window only when the one beside it has gone, so there the next one waits.
const ONE_AT_A_TIME = Platform.OS === "ios";
const SETTLE_MS = 50;
let goingAway = 0;
const listeners = new Set<() => void>();
function count(change: number) {
  goingAway += change;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const mustWait = () => ONE_AT_A_TIME && goingAway > 0;

// Android opens a window without the height of the bars, and adds that a moment later. So it gets the
// height of the whole app from the start: else what stands at the bottom would jump down on the way in.
const SHORT_AT_FIRST = Platform.OS === "android";

// What opens inside a window leaves together with it, and the window does not wait for that.
const noTrack = () => () => {};
const STAYS = { leaving: false, track: noTrack };
const LEAVES = { leaving: true, track: noTrack };

// Keeps showing what was there last. So the words of a question do not change while it leaves.
const Frozen = memo(
  function Frozen({ children }: { still: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => next.still,
);

type OverlayProps = {
  kind: Kind;
  visible: boolean;
  // Android Back, and a touch on the dimmed page.
  onAway: () => void;
  // iOS only: the window has left the screen.
  onDismiss?: () => void;
  // The room around the white part, and the white part itself.
  room?: ViewStyle;
  panel: ViewStyle;
  // Under the white part.
  below?: ReactNode;
  children: ReactNode;
};

function Moving({
  kind,
  open,
  onAway,
  onGone,
  room,
  panel,
  below,
  children,
}: Omit<OverlayProps, "visible" | "onDismiss"> & { open: boolean; onGone: () => void }) {
  const { height } = useWindowDimensions();
  const whole = useSafeAreaFrame().height;
  // With less motion it only fades.
  const still = useReducedMotion();
  const at = useSharedValue(0);
  // How far a sheet has to go. It comes from below the window, as what it loads can make it taller on
  // the way in, and leaves by its own height.
  const high = useSharedValue(height);
  const own = useRef(height);

  useEffect(() => {
    const { in: come, out: go } = TIMES[kind];
    const duration = still ? times.fade : open ? come : go;
    const easing = open ? curves.enter : curves.fade;
    const timing = { duration, easing, reduceMotion: ReduceMotion.Never };
    if (open) {
      at.set(withTiming(1, timing));
      return;
    }
    Keyboard.dismiss();
    if (at.get() === 1) high.set(own.current);
    at.set(
      withTiming(0, timing, (finished) => {
        if (finished) scheduleOnRN(onGone);
      }),
    );
  }, [at, high, kind, onGone, open, still]);

  const dim = useAnimatedStyle(() => ({ opacity: at.get() }));
  const place = useAnimatedStyle(() => {
    if (still || kind === "full") return { opacity: at.get(), transform: [{ translateY: 0 }] };
    const away = 1 - at.get();
    return kind === "sheet"
      ? { opacity: 1, transform: [{ translateY: away * high.get() }] }
      : { opacity: at.get(), transform: [{ translateY: away * RISE }] };
  });

  return (
    // While it leaves nothing in it can be touched. `collapsable`: else Android makes this view only at
    // that moment, puts everything in it anew, and a question on the sheet goes and comes back.
    <View
      collapsable={false}
      style={{
        flex: 1,
        minHeight: SHORT_AT_FIRST ? whole : undefined,
        pointerEvents: open ? "auto" : "none",
      }}
    >
      {kind === "full" ? null : (
        <>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.scrim, pointerEvents: "none" },
              dim,
            ]}
          />
          {/* The dimmed page is a button only for touch; screen readers use Close or Cancel. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={StyleSheet.absoluteFill}
            onPress={onAway}
          />
        </>
      )}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={kind !== "full"}
        // The property, not the style: in a style a browser does not know "box-none".
        pointerEvents="box-none"
        style={[{ flex: 1, justifyContent: "flex-end" }, room]}
      >
        <Animated.View
          accessibilityViewIsModal
          // Else Android would fade the card and what is on it one by one.
          needsOffscreenAlphaCompositing={kind !== "sheet"}
          onLayout={({ nativeEvent }) => {
            own.current = nativeEvent.layout.height;
          }}
          style={[panel, place]}
        >
          <Frozen still={!open}>{children}</Frozen>
        </Animated.View>
        {below}
      </KeyboardAvoidingView>
    </View>
  );
}

// The window behind Sheet, ConfirmDialog and the full-screen ones: it dims the page, moves its content
// in, and stays until that has moved out again. In a Presence it also leaves when it is taken away.
export function Overlay({ visible, onAway, onDismiss, ...rest }: OverlayProps) {
  const presence = use(PresenceContext);
  const track = presence?.track;
  const open = visible && !presence?.leaving;
  const inside = open ? STAYS : LEAVES;
  const waits = useSyncExternalStore(subscribe, mustWait, () => false);
  const [shown, setShown] = useState(false);
  const gone = useCallback(() => setShown(false), []);
  if (open && !shown && !waits) setShown(true);

  useEffect(() => {
    if (shown) return track?.();
  }, [shown, track]);

  useEffect(() => {
    if (!shown || open) return;
    count(1);
    return () => {
      setTimeout(() => count(-1), SETTLE_MS);
    };
  }, [shown, open]);

  return (
    <Modal
      visible={shown}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent={rest.kind === "full"}
      onRequestClose={() => {
        if (open) onAway();
      }}
      onDismiss={onDismiss}
    >
      <PresenceContext value={inside}>
        <Moving {...rest} open={open} onAway={onAway} onGone={gone} />
      </PresenceContext>
    </Modal>
  );
}
