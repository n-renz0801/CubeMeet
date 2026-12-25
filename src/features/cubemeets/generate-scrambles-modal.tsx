import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { colors } from "@/theme/colors";

import type { EventPlan } from "./events-rounds-step";
import { FORMAT_ATTEMPTS, fetchRounds } from "./rounds-api";
import { ScrambleGenerator } from "./scramble-generator";
import { addScrambles } from "./scrambles-api";
import { DEFAULT_SPARES } from "./spares-api";

type Job = { roundId: string; eventCode: string; count: number };

// Runs after Create Cubemeet: one round at a time, scrambles first, then spares. The Cubemeet
// already exists, so anything skipped or failed can be generated from the Scrambles sheet.
export function GenerateScramblesModal({
  cubemeetId,
  events,
  onFinished,
}: {
  cubemeetId: string;
  events: EventPlan[];
  onFinished: () => void;
}) {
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

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onFinished}
    >
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.scrim }}
      >
        <View style={CARD_SHADOW} className="w-full max-w-[360px] gap-3 rounded-2xl bg-card p-4">
          <Text
            accessibilityRole="header"
            className="text-center font-heading-extrabold text-lg text-ink"
          >
            {stopped ? "Some scrambles are missing" : "Generating scrambles"}
          </Text>
          {stopped ? null : <ActivityIndicator size="large" color={colors.primary} />}
          <Text
            accessibilityLiveRegion="polite"
            className="text-center font-body text-base text-gray-600"
          >
            {stopped
              ? "Your Cubemeet was created. Generate the rest from each round\u2019s Scrambles sheet."
              : jobs && job
                ? "Round " + (index + 1) + " of " + jobs.length
                : "Getting ready"}
          </Text>
          <Button
            label={stopped ? "Continue" : "Skip for now"}
            variant={stopped ? "primary" : "tonal"}
            large
            onPress={onFinished}
          />
          {job ? (
            <ScrambleGenerator
              key={job.roundId}
              eventCode={job.eventCode}
              count={job.count}
              onDone={(list) => {
                void addScrambles(job.roundId, list.join("\n")).then((result) =>
                  advance(result.ok),
                );
              }}
              onError={() => advance(false)}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
