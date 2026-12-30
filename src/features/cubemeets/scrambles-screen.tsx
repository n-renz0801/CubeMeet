import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchCrew, usePageLoad, type Crew, type PageLoad } from "./page-load";
import { fetchRounds, FORMAT_ATTEMPTS, roundName, roundsOf, type Round } from "./rounds-api";
import { ScrambleGenerator } from "./scramble-generator";
import { addScrambles, countScrambles, type ScrambleCount } from "./scrambles-api";
import { DEFAULT_SPARES, fetchSpareCounts } from "./spares-api";

type Scrambles = Crew & {
  events: CubemeetEvent[];
  rounds: Round[];
  counts: Map<string, ScrambleCount>;
  // Spares planned for each round.
  planned: Map<string, number>;
};

async function loadScrambles(cubemeetId: string): Promise<PageLoad<Scrambles>> {
  const [crew, events, rounds, spares] = await Promise.all([
    fetchCrew(cubemeetId),
    fetchEvents(cubemeetId),
    fetchRounds(cubemeetId),
    fetchSpareCounts(cubemeetId),
  ]);
  if (crew.kind !== "ready") return crew;
  if (!events.ok || !rounds.ok) return { kind: "error" };
  const counts =
    crew.role === "visitor"
      ? new Map<string, ScrambleCount>()
      : await countScrambles(rounds.items.map((round) => round.id));
  if (counts === null) return { kind: "error" };
  return {
    ...crew,
    events: events.items,
    rounds: rounds.items,
    counts,
    planned: spares.ok ? spares.byRound : new Map(),
  };
}

// "5 ready, 2 spare", and "4 of 5 ready" while some are missing.
function countText({ ready, spare }: ScrambleCount, round: Round): string {
  const needed = FORMAT_ATTEMPTS[round.format];
  const short = ready < needed && round.status !== "completed";
  return (
    ready + (short ? " of " + needed : "") + " ready" + (spare > 0 ? ", " + spare + " spare" : "")
  );
}

// Every round of a Cubemeet and how many scrambles it has. A round without any gets them here in
// one tap; everything else is on the page of the round.
export function ScramblesScreen({ cubemeetId }: { cubemeetId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => loadScrambles(cubemeetId), [cubemeetId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  // The round that gets its scrambles now. One at a time: the phone works hard on them.
  const [making, setMaking] = useState<Round | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const back = () => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } });
  const openRound = (round: Round) =>
    router.push({
      pathname: "/cubemeet-round-scrambles",
      params: { id: cubemeetId, round: round.id },
    });

  async function save(round: Round, list: string[]) {
    setSaving(true);
    const result = await addScrambles(round.id, list.join("\n"));
    if (!result.ok) setProblem(result.message);
    await refresh();
    setSaving(false);
    setMaking(null);
  }

  const shown = state.kind === "ready" && state.role !== "visitor" ? state : null;
  const events = shown?.events.filter((event) => roundsOf(shown.rounds, event.code).length > 0);

  return (
    <Page toolbar={<Toolbar title="Scrambles" onBack={back} />} outOfDate={outOfDate} {...pull}>
      {state.kind === "loading" ? <LoadingRows label="Loading the scrambles" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the scrambles"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? <NotAvailable onBack={back} /> : null}
      {state.kind === "ready" && shown === null ? (
        <StateBlock
          art="search"
          title="Only organizers see this"
          line="Your own scrambles are on the page of your round."
        />
      ) : null}
      {shown !== null && events?.length === 0 ? (
        <StateBlock art="first" title="No rounds yet" line="Add an event first." />
      ) : null}
      {shown !== null && events !== undefined && events.length > 0 ? (
        <Arrive>
          <View className="gap-6">
            {shown.rounds.some((round) => round.status === "upcoming") ? (
              <Text className="type-body-regular text-muted">
                Nobody sees these until the round starts.
              </Text>
            ) : null}
            {problem !== null ? <Note kind="problem" text={problem} /> : null}
            {events.map((event) => {
              const own = roundsOf(shown.rounds, event.code);
              return (
                <View key={event.code} className="gap-2.5">
                  <Text accessibilityRole="header" className="type-heading-section text-ink">
                    {event.name}
                  </Text>
                  <View>
                    {own.map((round, index) => {
                      const count = shown.counts.get(round.id);
                      const none = count === undefined || count.total === 0;
                      const name = roundName(round, own);
                      const canMake =
                        none &&
                        !event.isEnded &&
                        round.status !== "completed" &&
                        shown.cubemeet.status !== "concluded";
                      return (
                        <ListRow
                          key={round.id}
                          symbol={
                            <EventIcon code={event.code} size={24} color={colors.primary} hidden />
                          }
                          title={name}
                          detail={none ? (canMake ? "None yet" : "None") : countText(count, round)}
                          last={index === own.length - 1}
                          onPress={() => openRound(round)}
                          right={
                            canMake ? (
                              <Button
                                label="Make"
                                variant="secondary"
                                small
                                loading={making?.id === round.id}
                                disabled={making !== null && making.id !== round.id}
                                accessibilityLabel={
                                  "Make the scrambles of " + event.name + ", " + name
                                }
                                onPress={() => {
                                  setProblem(null);
                                  // The web build cannot make them; the page of the round can add them.
                                  if (Platform.OS === "web") openRound(round);
                                  else setMaking(round);
                                }}
                              />
                            ) : undefined
                          }
                        />
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </Arrive>
      ) : null}
      {making !== null && !saving && shown !== null ? (
        <ScrambleGenerator
          key={making.id}
          eventCode={making.eventCode}
          count={FORMAT_ATTEMPTS[making.format] + (shown.planned.get(making.id) ?? DEFAULT_SPARES)}
          onDone={(list) => void save(making, list)}
          onError={(reason) => {
            setMaking(null);
            setProblem("Couldn\u2019t make them: " + reason);
          }}
        />
      ) : null}
    </Page>
  );
}
