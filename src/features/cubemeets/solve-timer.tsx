import { Ionicons } from "@expo/vector-icons";
import { useKeepAwake } from "expo-keep-awake";
import { setStatusBarStyle } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";

import { formatTime } from "./round-results-api";
import type { Solve, SolveResult } from "./solves-api";

// Plain color strings (icons and styles need them): the Ongoing chip's green, navy and primary.
const GO_FILL = "#DCFCE7";
const NAVY = "#1B3FB8";
const PRIMARY = "#2457F5";

// How long the screen is held before the solve can start.
const HOLD_MS = 300;
// WCA inspection: warnings at 8 and 12 seconds, +2 from 15, DNF from 17.
const FIRST_WARNING_MS = 8000;
const SECOND_WARNING_MS = 12000;
const PLUS2_MS = 15000;
const DNF_MS = 17000;

type Phase = "ready" | "inspecting" | "running" | "saving" | "done" | "failed";
type Hold = "no" | "waiting" | "armed";

// The full-screen timer (Phase 8 slice 8e): tap to start inspection, hold and release to start the
// solve, tap to stop. Stopping SAVES the solve at once (owner decision, no confirm step). If the
// save fails the time stays on screen to be sent again.
export function SolveTimer({
  name,
  attempt,
  scramble,
  onSave,
  onDone,
  onClose,
}: {
  name: string;
  attempt: number;
  // Missing when the round has none, or the person may not see it.
  scramble?: string;
  onSave: (solve: Solve) => Promise<SolveResult>;
  // The person leaves the screen of a saved solve.
  onDone: (solve: Solve) => void;
  // The person leaves without a saved solve.
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  useKeepAwake();
  const [phase, setPhase] = useState<Phase>("ready");
  const [hold, setHold] = useState<Hold>("no");
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Solve | null>(null);
  const [message, setMessage] = useState("");

  // Touch and timer callbacks read these at once, without waiting for a new render.
  const phaseNow = useRef<Phase>("ready");
  const armed = useRef(false);
  const startedAt = useRef(0);
  const plus2 = useRef(false);
  const canLeave = useRef(false);
  const ticker = useRef<ReturnType<typeof setInterval>>(undefined);
  const holder = useRef<ReturnType<typeof setTimeout>>(undefined);

  function stopClocks() {
    clearInterval(ticker.current);
    clearTimeout(holder.current);
  }

  useEffect(() => {
    setStatusBarStyle("dark");
    return () => {
      clearInterval(ticker.current);
      clearTimeout(holder.current);
      setStatusBarStyle("light");
    };
  }, []);

  function go(next: Phase) {
    phaseNow.current = next;
    setPhase(next);
  }

  function send(solve: Solve) {
    go("saving");
    void onSave(solve).then((saved) => {
      if (saved.ok) {
        go("done");
        return;
      }
      setMessage(saved.message);
      go("failed");
    });
  }

  function register(solve: Solve) {
    stopClocks();
    armed.current = false;
    canLeave.current = false;
    setHold("no");
    setResult(solve);
    send(solve);
  }

  function startInspection() {
    startedAt.current = performance.now();
    setElapsed(0);
    go("inspecting");
    let warned = 0;
    ticker.current = setInterval(() => {
      const ms = performance.now() - startedAt.current;
      setElapsed(ms);
      if (ms >= DNF_MS) {
        register({ attempt, kind: "dnf", cs: null, plus2: false });
        return;
      }
      const warning = ms >= SECOND_WARNING_MS ? 2 : ms >= FIRST_WARNING_MS ? 1 : 0;
      if (warning > warned) {
        warned = warning;
        Vibration.vibrate(warning === 1 ? 200 : 500);
      }
    }, 100);
  }

  function startSolve() {
    stopClocks();
    plus2.current = performance.now() - startedAt.current >= PLUS2_MS;
    startedAt.current = performance.now();
    armed.current = false;
    setHold("no");
    setElapsed(0);
    go("running");
    ticker.current = setInterval(() => setElapsed(performance.now() - startedAt.current), 31);
  }

  function pressIn() {
    if (phaseNow.current === "running") {
      // Hundredths are cut off, never rounded up (WCA).
      const cs = Math.max(1, Math.floor((performance.now() - startedAt.current) / 10));
      register({ attempt, kind: "time", cs, plus2: plus2.current });
    } else if (phaseNow.current === "inspecting") {
      setHold("waiting");
      holder.current = setTimeout(() => {
        armed.current = true;
        setHold("armed");
      }, HOLD_MS);
    } else if (phaseNow.current === "done") {
      canLeave.current = true;
    }
  }

  function pressOut() {
    if (phaseNow.current !== "inspecting") return;
    clearTimeout(holder.current);
    if (armed.current) startSolve();
    else setHold("no");
  }

  function press() {
    if (phaseNow.current === "ready") startInspection();
    // Only a touch that BEGAN on the saved screen leaves it, not the one that stopped the clock.
    else if (phaseNow.current === "done" && canLeave.current && result) onDone(result);
  }

  function requestClose() {
    if (phaseNow.current === "running" || phaseNow.current === "saving") return;
    stopClocks();
    if (phaseNow.current === "done" && result) onDone(result);
    else onClose();
  }

  const finalText = !result
    ? ""
    : result.cs === null
      ? "DNF"
      : formatTime(result.cs) + (result.plus2 ? " +2" : "");
  const seconds = String(Math.floor(elapsed / 1000));
  const big =
    phase === "ready" || hold === "armed"
      ? "0.00"
      : phase === "inspecting"
        ? seconds
        : phase === "running"
          ? formatTime(Math.floor(elapsed / 10))
          : finalText;
  const note =
    phase !== "inspecting"
      ? ""
      : elapsed >= PLUS2_MS
        ? "+2"
        : elapsed >= SECOND_WARNING_MS
          ? "12 seconds"
          : elapsed >= FIRST_WARNING_MS
            ? "8 seconds"
            : "Inspection";
  const hint =
    phase === "ready"
      ? "Tap to start inspection"
      : phase === "inspecting"
        ? hold === "armed"
          ? "Release to start"
          : hold === "waiting"
            ? "Keep holding\u2026"
            : "Hold to start the solve"
        : phase === "running"
          ? "Tap anywhere to stop"
          : phase === "saving"
            ? "Saving\u2026"
            : phase === "done"
              ? "Saved. Tap to go back."
              : "";

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={requestClose}>
      <View
        className="flex-1 bg-surface"
        style={hold === "armed" ? { backgroundColor: GO_FILL } : undefined}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[
            phase === "ready" || phase === "inspecting" ? scramble : "",
            note,
            big,
            hint,
          ]
            .filter(Boolean)
            .join(", ")}
          onPressIn={pressIn}
          onPressOut={pressOut}
          onPress={press}
          className="flex-1 items-center justify-center px-6"
        >
          {phase === "running" ? null : (
            <Text className="text-center font-body-medium text-lg text-ink">
              {name + "\n" + "Attempt " + attempt}
            </Text>
          )}
          {scramble && (phase === "ready" || phase === "inspecting") ? (
            <Text className="mt-4 text-center font-heading-extrabold text-2xl text-ink">
              {scramble}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="my-4 w-full text-center font-heading-extrabold text-ink"
            style={{ fontSize: 80, lineHeight: 96, fontVariant: ["tabular-nums"] }}
          >
            {big}
          </Text>
          {note === "" ? null : (
            <Text
              accessibilityLiveRegion="polite"
              className="mb-2 font-heading-extrabold text-2xl text-primary"
            >
              {note}
            </Text>
          )}
          {phase === "saving" ? <ActivityIndicator color={PRIMARY} /> : null}
          <Text className="mt-2 text-center font-body text-base text-gray-600">{hint}</Text>
        </Pressable>
        {phase === "failed" && result ? (
          <View className="gap-2 px-6" style={{ paddingBottom: insets.bottom + 24 }}>
            <Text accessibilityRole="alert" className="text-center font-body text-base text-error">
              {message}
            </Text>
            <Button label="Save again" onPress={() => send(result)} />
            <Button label="Close without saving" variant="tonal" onPress={requestClose} />
          </View>
        ) : null}
        {phase === "ready" || phase === "inspecting" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close timer"
            onPress={requestClose}
            className="absolute right-4 h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
            style={{ top: insets.top + 8 }}
          >
            <Ionicons name="close" size={22} color={NAVY} />
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}
