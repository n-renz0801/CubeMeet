import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { IconButton } from "@/components/ui/action-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import type { CubemeetEvent } from "./events-api";
import { openRound } from "./events-section";
import { Podium } from "./podium-card";
import { formatName, type Round } from "./rounds-api";
import { canEnd, useEventActions } from "./use-event-actions";
import { useEvents } from "./use-events";
import { useRemovalRights } from "./use-removal-rights";

// One event: its name, its rounds (each opens the round) and, when it has ended, its podium.
function EventCard({
  event,
  rounds,
  onOpenRound,
  onAddRound,
  onAsk,
}: {
  event: CubemeetEvent;
  rounds: Round[];
  onOpenRound: (round: Round) => void;
  // Set for people who may add a round to it now.
  onAddRound?: () => void;
  // Set for people who may change it. Each asks before it runs.
  onAsk?: (kind: "end" | "reopen" | "remove") => void;
}) {
  const last = rounds[rounds.length - 1];
  return (
    <Card>
      <View className="min-h-[56px] flex-row items-center gap-3 py-1.5 pl-4 pr-2">
        <EventIcon code={event.code} size={26} hidden />
        <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
          {event.name}
        </Text>
        {event.isEnded ? <StatusChip status="ended" /> : null}
        {onAddRound && last ? (
          <IconButton
            icon="add"
            tone="blue"
            label={"Add a round to " + event.name}
            onPress={onAddRound}
          />
        ) : null}
        {onAsk && canEnd(event, rounds) ? (
          <IconButton icon="flag" label={"End " + event.name} onPress={() => onAsk("end")} />
        ) : null}
        {onAsk && event.isEnded ? (
          <IconButton
            icon="lock-open"
            label={"Reopen " + event.name}
            onPress={() => onAsk("reopen")}
          />
        ) : null}
        {onAsk ? (
          <IconButton icon="trash" label={"Remove " + event.name} onPress={() => onAsk("remove")} />
        ) : null}
      </View>
      {event.isEnded && last ? <Podium key={last.id} roundId={last.id} /> : null}
      {rounds.map((round) => (
        <Pressable
          key={round.id}
          accessibilityRole="button"
          accessibilityLabel={
            event.name +
            " round " +
            round.number +
            ", " +
            formatName(round.format) +
            ", " +
            round.status +
            ". Opens the round."
          }
          onPress={() => onOpenRound(round)}
          className="min-h-[60px] flex-row items-center gap-3 border-t border-line px-4 py-2 active:bg-ink/5"
        >
          <View className="flex-1">
            <Text className="font-body-medium text-base text-ink">{"Round " + round.number}</Text>
            <Text className="font-body text-sm text-muted">{formatName(round.format)}</Text>
          </View>
          <StatusChip status={round.status} />
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      ))}
      {rounds.length === 0 ? (
        <View className="min-h-[52px] flex-row items-center border-t border-line px-4">
          <Text className="flex-1 font-body text-base text-muted">No rounds yet</Text>
          {onAddRound ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Add a round to " + event.name}
              onPress={onAddRound}
              className="min-h-[44px] justify-center pl-2 active:opacity-70"
            >
              <Text className="font-body-medium text-base text-primary">Add round</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

// Events and rounds of one Cubemeet (route `/cubemeet-events?id=`): every event with its rounds
// underneath. The creator and organizers of an Upcoming or Ongoing Cubemeet add events and use the
// icons of each event; everyone else reads. The database decides again on every change.
export function EventsScreen({ cubemeetId }: { cubemeetId: string }) {
  const rights = useRemovalRights(cubemeetId);
  const { view, items, concluded, rounds, outOfDate, refresh, retry } = useEvents(cubemeetId);
  const pull = usePullRefresh(() => {
    rights.reload();
    return refresh();
  });
  useRefreshOnReturn(refresh);

  const canChange = rights.canManage && !concluded;
  const roundsOf = (code: string) => rounds.filter((round) => round.eventCode === code);

  function reloadAll() {
    rights.reload();
    void refresh();
  }

  const actions = useEventActions({ cubemeetId, events: items, rounds, onChanged: reloadAll });

  let body: ReactNode;
  if (view === "loading") {
    body = <RowSkeleton label="Loading the events" />;
  } else if (view === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load events"} onRetry={retry} />;
  } else if (items.length === 0) {
    body = (
      <StateBlock
        icon="cube"
        title="No events yet"
        line={
          canChange
            ? "Add the events people can compete in."
            : concluded
              ? "This Cubemeet had no events."
              : "The organizers haven\u2019t added events yet."
        }
      />
    );
  } else {
    body = (
      <View className="gap-4">
        {items.map((event) => (
          <EventCard
            key={event.code}
            event={event}
            rounds={roundsOf(event.code)}
            onOpenRound={(round) => openRound(cubemeetId, round.id)}
            onAddRound={canChange && !event.isEnded ? () => actions.addRound(event) : undefined}
            onAsk={canChange ? (kind) => actions.ask(kind, event) : undefined}
          />
        ))}
      </View>
    );
  }

  return (
    <Screen
      title="Events and rounds"
      onBack={() => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } })}
      outOfDate={outOfDate}
      {...pull}
      footer={
        canChange && view === "ready" ? (
          <Button
            label="Add events"
            icon="add"
            variant={items.length === 0 ? "primary" : "tonal"}
            large
            onPress={actions.addEvents}
          />
        ) : null
      }
    >
      {body}

      {actions.overlays}
    </Screen>
  );
}
