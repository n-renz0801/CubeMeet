import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  Text,
  Vibration,
  View,
  type GestureResponderEvent,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Overlay } from "@/components/ui/overlay";
import { RoundButton } from "@/components/ui/round-button";
import { Spinner } from "@/components/ui/spinner";
import { StageLight } from "@/components/ui/stage";
import { usePressed } from "@/components/ui/use-pressed";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { formatTime } from "../round-results-api";
import type { Solve, SolveResult } from "../solves-api";

import { INSPECTION_MS, InspectionRing } from "./inspection-ring";

// How long the screen is held before the solve can start.
const HOLD_MS = 300;
// WCA inspection: warnings at 8 and 12 seconds, +2 from 15, DNF from 17.
const FIRST_WARNING_MS = 8000;
const SECOND_WARNING_MS = 12000;
const DNF_MS = 17000;
// The hands that stopped the clock can land on the buttons that come up: those touches do not count.
const SETTLE_MS = 500;

const WEB = Platform.OS === "web";

// A browser answers a long touch by selecting text, opening a menu or scrolling, and then takes the
// touch away from the page. None of that may happen under a hand that holds the timer.
function keepTouch(surface: View | null) {
  if (!WEB || surface === null) return;
  const element = surface as unknown as HTMLElement;
  const keep = (event: Event) => event.preventDefault();
  const noMenu = (event: Event) => {
    event.preventDefault();
    // Else the press would end here, with the finger still down.
    event.stopPropagation();
  };
  // Not passive: only then may the page say no. React's own touch events cannot.
  element.addEventListener("touchstart", keep, { passive: false });
  element.addEventListener("contextmenu", noMenu);
  return () => {
    element.removeEventListener("touchstart", keep);
    element.removeEventListener("contextmenu", noMenu);
  };
}

// On the web a press also ends when the browser takes the touch away, with the finger still down.
const RELEASES = ["touchend", "mouseup", "keyup"];
function letGo(event: GestureResponderEvent) {
  if (!WEB) return true;
  // A key gives the browser's own event, without `nativeEvent`.
  const source = (event.nativeEvent ?? event) as unknown as Event;
  return RELEASES.includes(source.type);
}

type Phase = "inspecting" | "running" | "saving" | "saved" | "failed";

// A glass pill on the stage. The chosen one has an edge and a check.
function GlassPill({
  label,
  spoken = label,
  picked,
  grow = false,
  onPress,
}: {
  label: string;
  spoken?: string;
  picked?: boolean;
  grow?: boolean;
  onPress: () => void;
}) {
  const { style, touch } = usePressed();
  return (
    <Animated.View style={[grow ? { flex: 1 } : undefined, style]}>
      <Pressable
        {...touch}
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityState={{ selected: picked }}
        onPress={onPress}
        className={
          "min-h-[56px] flex-row items-center justify-center gap-2.5 rounded-full px-4 py-2 " +
          (picked
            ? "border-2 border-on-primary bg-on-primary/25 active:bg-on-primary/40"
            : "bg-on-primary/15 active:bg-on-primary/30")
        }
      >
        {picked ? <Icon name="check" size={18} color={colors.onPrimary} /> : null}
        <Text
          maxFontSizeMultiplier={1.4}
          textBreakStrategy="simple"
          className="type-button-large px-0.5 text-center text-on-primary"
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// The full-screen timer. Inspection starts as it opens; hold and release to start the solve, tap to
// stop. Stopping SAVES the solve at once (owner decision, no confirm step). If that fails the time
// stays on screen to be sent again.
export function SolveTimer({
  name,
  attempt,
  last,
  onSave,
  onNext,
  onClose,
}: {
  name: string;
  attempt: number;
  // No attempt is left after this one.
  last: boolean;
  onSave: (solve: Solve) => Promise<SolveResult>;
  onNext: (solve: Solve) => void;
  // Leaves the screen, with the solve as it was last saved, or null.
  onClose: (saved: Solve | null) => void;
}) {
  const insets = useSafeAreaInsets();
  useKeepAwake();
  const [phase, setPhase] = useState<Phase>("inspecting");
  const [armed, setArmed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Solve | null>(null);
  const [saved, setSaved] = useState<Solve | null>(null);
  // The time of the clock in hundredths; null when inspection ran out. A DNF keeps it, to go back to.
  const [clock, setClock] = useState<number | null>(null);
  const [problem, setProblem] = useState("");

  // Touch and timer callbacks read these at once, without waiting for a new render.
  const phaseNow = useRef<Phase>("inspecting");
  const armedNow = useRef(false);
  const startedAt = useRef(0);
  const stoppedAt = useRef(0);
  const ticker = useRef<ReturnType<typeof setInterval>>(undefined);
  const holder = useRef<ReturnType<typeof setTimeout>>(undefined);

  function go(next: Phase) {
    phaseNow.current = next;
    setPhase(next);
  }

  function send(solve: Solve) {
    setResult(solve);
    go("saving");
    void onSave(solve).then((answer) => {
      if (answer.ok) {
        setSaved(solve);
        go("saved");
        return;
      }
      feel.failed();
      setProblem(
        answer.offline
          ? "Not saved, no connection"
          : answer.stale
            ? answer.message
            : "Not saved. Try again.",
      );
      go("failed");
    });
  }

  function register(solve: Solve) {
    clearInterval(ticker.current);
    clearTimeout(holder.current);
    armedNow.current = false;
    setArmed(false);
    stoppedAt.current = performance.now();
    setClock(solve.cs);
    send(solve);
  }

  // Runs once, for the inspection that starts with the screen; the clock itself needs no render.
  const inspect = useRef((ms: number) => {
    if (ms < DNF_MS) return;
    register({ attempt, kind: "dnf", cs: null, plus2: false });
  });
  useEffect(() => {
    startedAt.current = performance.now();
    let warned = 0;
    ticker.current = setInterval(() => {
      const ms = performance.now() - startedAt.current;
      setElapsed(ms);
      const warning = ms >= SECOND_WARNING_MS ? 2 : ms >= FIRST_WARNING_MS ? 1 : 0;
      if (warning > warned) {
        warned = warning;
        Vibration.vibrate(warning === 1 ? 200 : 500);
        AccessibilityInfo.announceForAccessibility(warning === 1 ? "8 seconds" : "12 seconds");
      }
      inspect.current(ms);
    }, 100);
    return () => {
      clearInterval(ticker.current);
      clearTimeout(holder.current);
    };
  }, []);

  const [late, setLate] = useState(false);

  function startSolve() {
    clearInterval(ticker.current);
    setLate(performance.now() - startedAt.current >= INSPECTION_MS);
    startedAt.current = performance.now();
    armedNow.current = false;
    setArmed(false);
    setElapsed(0);
    go("running");
    ticker.current = setInterval(() => setElapsed(performance.now() - startedAt.current), 31);
  }

  function pressIn() {
    if (phaseNow.current === "running") {
      // Hundredths are cut off, never rounded up (WCA).
      const cs = Math.max(1, Math.floor((performance.now() - startedAt.current) / 10));
      register({ attempt, kind: "time", cs, plus2: late });
      feel.hit();
    } else if (phaseNow.current === "inspecting") {
      clearTimeout(holder.current);
      holder.current = setTimeout(() => {
        armedNow.current = true;
        setArmed(true);
        // The hand covers the screen, so the green is felt too.
        feel.hit();
      }, HOLD_MS);
    }
  }

  function pressOut(event: GestureResponderEvent) {
    if (phaseNow.current !== "inspecting") return;
    clearTimeout(holder.current);
    if (!armedNow.current) return;
    if (letGo(event)) {
      startSolve();
      return;
    }
    // Not a release, so the solve does not start: the screen has to be held again.
    armedNow.current = false;
    setArmed(false);
  }

  const settled = () => performance.now() - stoppedAt.current > SETTLE_MS;

  // +2 and DNF exclude each other, and a second tap takes one back. Each tap saves again.
  function choose(kind: "plus2" | "dnf") {
    if (phaseNow.current !== "saved" || clock === null || result === null || !settled()) return;
    feel.tick();
    if (kind === "dnf" && result.kind === "time") {
      send({ attempt, kind: "dnf", cs: null, plus2: false });
    } else {
      send({ attempt, kind: "time", cs: clock, plus2: kind === "plus2" && !result.plus2 });
    }
  }

  function next() {
    if (saved !== null && settled()) onNext(saved);
  }

  function requestClose() {
    if (phaseNow.current === "running" || phaseNow.current === "saving") return;
    clearInterval(ticker.current);
    clearTimeout(holder.current);
    onClose(saved);
  }

  const over = phase === "saving" || phase === "saved" || phase === "failed";
  const finalText =
    result === null
      ? ""
      : result.cs === null
        ? "DNF"
        : formatTime(result.cs + (result.plus2 ? 200 : 0));
  const big =
    phase === "inspecting"
      ? armed
        ? "0.00"
        : String(Math.floor(elapsed / 1000))
      : phase === "running"
        ? formatTime(Math.floor(elapsed / 10))
        : finalText;
  const penalty = phase === "inspecting" && !armed && elapsed >= INSPECTION_MS;
  const hint =
    phase === "running" ? "Tap anywhere to stop" : armed ? "Release to start" : "Hold to start";

  return (
    <Overlay kind="full" visible onAway={requestClose} panel={{ flex: 1 }}>
      <View
        className={"flex-1 " + (armed ? "bg-success" : "bg-primary")}
        style={WEB ? { userSelect: "none" } : undefined}
      >
        {armed ? null : <StageLight />}
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center px-5"
          aria-hidden={!over}
        >
          {phase === "inspecting" ? (
            <View className="absolute">
              <InspectionRing full={armed} />
            </View>
          ) : null}
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={TABULAR}
            className="type-time-timer w-full text-center text-on-primary"
          >
            {big}
          </Text>
          {/* Hangs below the time, so the time stays in the middle. */}
          <View className="absolute top-1/2 w-full items-center pt-[56px]">
            {penalty ? (
              <Text allowFontScaling={false} className="type-heading-section text-on-primary">
                +2
              </Text>
            ) : null}
            {over ? (
              <View
                accessibilityRole={phase === "failed" ? "alert" : undefined}
                accessibilityLiveRegion="polite"
                className="flex-row items-center gap-2 px-5"
              >
                {phase === "saving" ? (
                  <Spinner size={20} color={colors.onPrimary} />
                ) : (
                  <Icon
                    name={phase === "saved" ? "check" : "alert"}
                    size={20}
                    color={colors.onPrimary}
                  />
                )}
                <Text className="type-heading-group shrink text-center text-on-primary">
                  {phase === "saving" ? "Saving" : phase === "saved" ? "Saved" : problem}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        {phase === "running" ? null : (
          <View
            pointerEvents="none"
            className="items-center gap-0.5 px-[78px]"
            style={{ paddingTop: Math.max(insets.top + 8, 20) }}
          >
            <Text
              numberOfLines={2}
              maxFontSizeMultiplier={1.3}
              className="type-heading-section text-center text-on-primary"
            >
              {name}
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              className={"type-body-regular " + (armed ? "text-on-primary" : "text-on-stage")}
            >
              {"Attempt " + attempt}
            </Text>
          </View>
        )}
        {over ? null : (
          <>
            <Text
              pointerEvents="none"
              aria-hidden
              maxFontSizeMultiplier={1.4}
              className="type-heading-group absolute w-full px-5 text-center text-on-primary"
              style={{ bottom: insets.bottom + 56 }}
            >
              {hint}
            </Text>
            <Pressable
              ref={keepTouch}
              accessibilityRole="button"
              accessibilityLabel={big + (penalty ? ", plus 2" : "") + ", " + hint}
              onPressIn={pressIn}
              onPressOut={pressOut}
              className="absolute inset-0"
            />
          </>
        )}
        {phase === "inspecting" && !armed ? (
          <View className="absolute left-5" style={{ top: Math.max(insets.top + 4, 16) }}>
            <RoundButton icon="close" label="Close timer" kind="glass" onPress={requestClose} />
          </View>
        ) : null}
        {over ? (
          <View
            className="absolute bottom-0 w-full max-w-[480px] gap-3 self-center px-5"
            style={{ paddingBottom: Math.max(insets.bottom + 4, 20) }}
          >
            {phase === "failed" && result ? (
              <>
                <Button label="Save again" variant="stage" large onPress={() => send(result)} />
                <GlassPill label="Close without saving" onPress={requestClose} />
              </>
            ) : saved !== null ? (
              // Stays in view while a change is saved.
              <>
                {clock !== null && result !== null ? (
                  <View className="flex-row gap-2">
                    <GlassPill
                      grow
                      label="+2"
                      spoken="Plus 2 seconds"
                      picked={result.plus2}
                      onPress={() => choose("plus2")}
                    />
                    <GlassPill
                      grow
                      label="DNF"
                      picked={result.kind === "dnf"}
                      onPress={() => choose("dnf")}
                    />
                  </View>
                ) : null}
                <Button
                  label={last ? "Done" : "Next attempt"}
                  variant="stage"
                  large
                  onPress={() => {
                    if (phaseNow.current === "saved") next();
                  }}
                />
              </>
            ) : null}
          </View>
        ) : null}
      </View>
    </Overlay>
  );
}
