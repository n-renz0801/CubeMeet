import { useCallback, useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { TABULAR } from "@/theme/tabular";

import { AddScramblesSheet } from "./add-scrambles-sheet";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchCrew, usePageLoad, type Crew, type PageLoad } from "./page-load";
import { fetchRoundResults } from "./round-results-api";
import { fetchRounds, FORMAT_ATTEMPTS, roundName, type Round } from "./rounds-api";
import { fetchScrambles, replaceScramble, type ScrambleData } from "./scrambles-api";
import { fetchRoundSpares } from "./spares-api";

type RoundScrambles = Crew & {
  event: CubemeetEvent;
  round: Round;
  name: string;
  // Null for someone who does not run the Cubemeet.
  data: ScrambleData | null;
  planned: number;
  // Who got an extra scramble.
  names: Map<string, string>;
};

async function loadRound(cubemeetId: string, roundId: string): Promise<PageLoad<RoundScrambles>> {
  const [crew, events, rounds] = await Promise.all([
    fetchCrew(cubemeetId),
    fetchEvents(cubemeetId),
    fetchRounds(cubemeetId),
  ]);
  if (crew.kind !== "ready") return crew;
  if (!events.ok || !rounds.ok) return { kind: "error" };
  const round = rounds.items.find((item) => item.id === roundId);
  const event = events.items.find((item) => item.code === round?.eventCode);
  if (round === undefined || event === undefined) return { kind: "notFound" };
  const base = { ...crew, event, round, name: roundName(round, rounds.items) };
  if (crew.role === "visitor") {
    return { ...base, data: null, planned: 0, names: new Map() };
  }
  const [scrambles, planned] = await Promise.all([
    fetchScrambles(roundId),
    fetchRoundSpares(roundId),
  ]);
  if (!scrambles.ok) return { kind: "error" };
  const { data } = scrambles;
  const results = data.items.some((item) => item.profileId !== null)
    ? await fetchRoundResults(roundId)
    : null;
  const names = new Map(results?.ok ? results.rows.map((row) => [row.profileId, row.name]) : []);
  return { ...base, data, planned, names };
}

// Big cubes, Megaminx and Square-1 get the small letters.
const LONG = 90;

function ScrambleRow({
  number,
  body,
  note,
  right,
}: {
  number: number;
  body: string | null;
  // Whose it is.
  note?: string;
  right?: ReactNode;
}) {
  const moves = body?.trim().split(/\s+/) ?? [];
  const long = (body?.length ?? 0) > LONG;
  return (
    <View className="flex-row items-center gap-3.5 border-b border-line py-[14.5px]">
      <Text
        style={[TABULAR, { width: 26 }]}
        maxFontSizeMultiplier={1.3}
        className="type-number-rank text-center text-primary"
      >
        {number}
      </Text>
      <View className="flex-1 gap-1">
        {note ? <Text className="type-body-small text-muted">{note}</Text> : null}
        {body === null ? (
          <Text className="type-body-regular text-muted">None yet</Text>
        ) : (
          <Text
            selectable
            accessibilityLabel={"Scramble " + number + ": " + moves.join(" ")}
            className={(long ? "type-scramble-long" : "type-scramble-short") + " text-ink"}
          >
            {moves.join(long ? "  " : "   ")}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-[22px]">
      <Text accessibilityRole="header" className="type-heading-section pb-1 text-ink">
        {title}
      </Text>
      {children}
    </View>
  );
}

// The scrambles of one round. Until it starts only how many there are; after that all of them, and an
// attempt without times can take a spare instead.
export function RoundScramblesScreen({
  cubemeetId,
  roundId,
}: {
  cubemeetId: string;
  roundId: string;
}) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => loadRound(cubemeetId, roundId), [cubemeetId, roundId]),
  );
  const pull = usePullRefresh(refresh);
  const [adding, setAdding] = useState(false);
  const swap = useConfirmAction<number>((attempt) =>
    replaceScramble(roundId, attempt).then((result) => {
      if (result.ok || result.stale) void refresh();
      return result;
    }),
  );

  const back = () => goBackOr({ pathname: "/cubemeet-scrambles", params: { id: cubemeetId } });
  const ready = state.kind === "ready" ? state : null;
  const data = ready?.data ?? null;

  let body: ReactNode = null;
  let missing = { attempts: 0, spares: 0 };
  let canChange = false;
  if (state.kind === "loading") {
    body = <LoadingRows label="Loading the scrambles" />;
  } else if (state.kind === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load the scrambles"} onRetry={retry} />;
  } else if (state.kind === "notFound") {
    body = <NotAvailable onBack={back} />;
  } else if (data === null) {
    body = (
      <StateBlock
        art="search"
        title="Only organizers see this"
        line="Your own scrambles are on the page of your round."
      />
    );
  } else {
    const { round, event, planned, names, cubemeet } = state;
    canChange = cubemeet.status !== "concluded" && !event.isEnded && round.status !== "completed";
    const slots = Array.from({ length: FORMAT_ATTEMPTS[round.format] }, (_, index) => index + 1);
    const shared = new Map(
      data.items
        .filter((item) => item.attempt !== null && item.profileId === null)
        .map((item) => [item.attempt, item]),
    );
    const spares = data.items.filter((item) => item.attempt === null);
    const extras = data.items.filter((item) => item.attempt !== null && item.profileId !== null);
    missing = {
      attempts: slots.filter((slot) => !data.timed.has(slot) && !shared.has(slot)).length,
      spares: Math.max(0, planned - spares.length),
    };
    const filled = slots.filter((slot) => shared.has(slot)).length;
    body =
      data.items.length === 0 ? (
        <StateBlock
          art="first"
          title="No scrambles yet"
          line={canChange ? "Add them with the plus." : undefined}
        />
      ) : round.status === "upcoming" ? (
        <Arrive>
          <Text className="type-body-regular pb-2 text-muted">
            Nobody sees these until the round starts.
          </Text>
          <ListRow title="Ready" value={filled + " of " + slots.length} />
          <ListRow title="Spare" value={String(spares.length)} last />
        </Arrive>
      ) : (
        <Arrive>
          <View className="-mt-3">
            {slots.map((slot) => (
              <ScrambleRow
                key={slot}
                number={slot}
                body={shared.get(slot)?.body ?? null}
                right={
                  canChange && shared.has(slot) && spares.length > 0 && !data.timed.has(slot) ? (
                    <RoundButton
                      icon="swap"
                      size={44}
                      label={"Swap scramble " + slot + " for a spare"}
                      onPress={() => swap.ask(slot)}
                    />
                  ) : undefined
                }
              />
            ))}
            {spares.length > 0 ? (
              <Part title="Spare">
                {spares.map((item, index) => (
                  <ScrambleRow key={item.id} number={slots.length + index + 1} body={item.body} />
                ))}
              </Part>
            ) : null}
            {extras.length > 0 ? (
              <Part title="Redos">
                {extras.map((item) => (
                  <ScrambleRow
                    key={item.id}
                    number={item.attempt ?? 0}
                    body={item.body}
                    note={names.get(item.profileId ?? "") ?? "Someone"}
                  />
                ))}
              </Part>
            ) : null}
          </View>
        </Arrive>
      );
  }

  return (
    <Page
      toolbar={
        <Toolbar
          title={ready ? ready.event.name + ", " + ready.name : "Scrambles"}
          onBack={back}
          right={
            canChange ? (
              <RoundButton icon="plus" label="Add scrambles" onPress={() => setAdding(true)} />
            ) : undefined
          }
        />
      }
      outOfDate={outOfDate}
      {...pull}
    >
      {body}
      <Presence>
        {adding && ready !== null && canChange ? (
          <AddScramblesSheet
            roundId={roundId}
            eventCode={ready.round.eventCode}
            missing={missing}
            onClose={() => setAdding(false)}
            onChanged={() => void refresh()}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...swap.dialog}
        tone="primary"
        title={"Swap scramble " + (swap.target ?? "") + "?"}
        message={"The next spare takes its place. The old one can\u2019t be used again."}
        confirmLabel="Swap"
      />
    </Page>
  );
}
