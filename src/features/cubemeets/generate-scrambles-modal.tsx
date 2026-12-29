import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { StageLight } from "@/components/ui/stage";
import { Title } from "@/components/ui/title";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";
import { TABULAR } from "@/theme/tabular";

import type { EventPlan } from "./event-plan";
import { FORMAT_ATTEMPTS, fetchRounds } from "./rounds-api";
import { ScrambleGenerator } from "./scramble-generator";
import { addScrambles } from "./scrambles-api";
import { DEFAULT_SPARES } from "./spares-api";

const CUBE = require("@/../assets/images/cube.png");

type Job = { roundId: string; eventCode: string; count: number };

// `part` is 0 to 1.
function Progress({ part }: { part: number }) {
  const fill = useAnimatedStyle(() => ({
    width: withTiming(`${part * 100}%`, { duration: 420, easing: curves.move }),
  }));
  return (
    <View aria-hidden className="h-3 overflow-hidden rounded-full">
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.stageDeep, opacity: 0.32 }]}
      />
      <Animated.View
        style={[{ height: 12, borderRadius: 6, backgroundColor: colors.onPrimary }, fill]}
      />
    </View>
  );
}

// Runs after Create Cubemeet: one round at a time, scrambles first, then spares. The Cubemeet
// already exists, so anything skipped or failed can be made on its Scrambles page.
export function GenerateScramblesModal({
  cubemeetId,
  events,
  onFinished,
}: {
  cubemeetId: string;
  events: EventPlan[];
  onFinished: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [plan] = useState(events);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(0);
  const alive = useRef(true);
  const finish = useRef(onFinished);
  useEffect(() => {
    finish.current = onFinished;
  });

  useEffect(() => {
    alive.current = true;
    void fetchRounds(cubemeetId).then((result) => {
      if (!alive.current) return;
      if (!result.ok) {
        setLoadFailed(true);
        return;
      }
      const list = result.items.map((round) => {
        const planned = plan.find((event) => event.code === round.eventCode);
        const spares = planned?.rounds[round.number - 1]?.spares ?? DEFAULT_SPARES;
        return {
          roundId: round.id,
          eventCode: round.eventCode,
          count: FORMAT_ATTEMPTS[round.format] + spares,
        };
      });
      if (list.length === 0) finish.current();
      else setJobs(list);
    });
    return () => {
      alive.current = false;
    };
  }, [cubemeetId, plan]);

  const job = jobs?.[index];
  const stopped = loadFailed || (jobs !== null && index >= jobs.length && failed > 0);

  function advance(ok: boolean) {
    if (!alive.current || !jobs) return;
    const problems = failed + (ok ? 0 : 1);
    setFailed(problems);
    setIndex(index + 1);
    if (index + 1 >= jobs.length && problems === 0) finish.current();
  }

  const part = stopped ? 1 : jobs ? Math.min(1, (index + 1) / jobs.length) : 0;
  const line = stopped
    ? "Make the rest later, in Manage."
    : jobs && job
      ? "Round " + (index + 1) + " of " + jobs.length
      : "Getting ready";

  return (
    <Modal
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onFinished}
    >
      <View className="flex-1 bg-primary">
        <StageLight />
        <View
          className="w-full max-w-[480px] flex-1 self-center"
          style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 22) + 12 }}
        >
          <View className="flex-1 justify-center">
            <Image
              source={CUBE}
              contentFit="contain"
              accessible={false}
              style={{ width: "100%", maxHeight: 390, flex: 1 }}
            />
          </View>
          <View className="gap-2.5 px-5 pb-[22px] pt-[26px]">
            <Title kind="stage" maxFontSizeMultiplier={1.15} className="text-on-primary">
              {stopped ? "Some scrambles are missing" : "Making scrambles"}
            </Title>
            <Text
              accessibilityLiveRegion="polite"
              style={TABULAR}
              className="type-heading-group text-on-primary"
            >
              {line}
            </Text>
          </View>
          <View className="gap-[22px] px-5">
            {stopped ? null : <Progress part={part} />}
            {stopped ? (
              <Button label="Continue" variant="stage" large onPress={onFinished} />
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={onFinished}
                className="min-h-[44px] items-center justify-center self-center rounded-full px-5 active:bg-on-primary/20"
              >
                <Text
                  textBreakStrategy="simple"
                  className="type-label-control px-px text-on-primary"
                >
                  Skip, make them later
                </Text>
              </Pressable>
            )}
          </View>
        </View>
        {job ? (
          <ScrambleGenerator
            key={job.roundId}
            eventCode={job.eventCode}
            count={job.count}
            onDone={(list) => {
              void addScrambles(job.roundId, list.join("\n")).then((result) => advance(result.ok));
            }}
            onError={() => advance(false)}
          />
        ) : null}
      </View>
    </Modal>
  );
}
