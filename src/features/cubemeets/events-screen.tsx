import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { ActionMenu, MenuButton, type MenuItem } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

import { AddEventsSheet } from "./add-events-sheet";
import { AddRoundSheet } from "./add-round-sheet";
import { EventIcon } from "./event-icon";
import { removeEvent, setEventEnded, type CubemeetEvent } from "./events-api";
import { openRound } from "./events-section";
import { Podium } from "./podium-card";
import { formatName, type Round } from "./rounds-api";
import { useEvents } from "./use-events";
import { useRemovalRights } from "./use-removal-rights";

type Question = { kind: "end" | "reopen" | "remove"; event: CubemeetEvent };

const QUESTIONS: Record<Question["kind"], { verb: string; message: string; confirm: string }> = {
  end: {
    verb: "End",
    message: "The rounds are locked and nobody can join or drop this event until you reopen it.",
    confirm: "End event",
  },
  reopen: {
    verb: "Reopen",
    message: "Rounds can be added and changed again, and people can join or drop this event.",
    confirm: "Reopen event",
  },
  remove: {
    verb: "Remove",
    message:
      "The registrations, rounds and solves of this event will be permanently deleted. You can add the event again later, but nothing is restored.",
    confirm: "Remove",
  },
};

// One event: its name, its rounds (each opens the round) and, when it has ended, its podium.
function EventCard({
  event,
  rounds,
  onOpenRound,
  onAddRound,
  onMore,
}: {
  event: CubemeetEvent;
  rounds: Round[];
  onOpenRound: (round: Round) => void;
  // Set for people who may add a round to it now.
  onAddRound?: () => void;
  // Set for people who may change it.
  onMore?: () => void;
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
        {onMore ? <MenuButton label={"More for " + event.name} onPress={onMore} /> : null}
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
// underneath. The creator and organizers of an Upcoming or Ongoing Cubemeet add events and use each
// event's "..." menu; everyone else reads. The database decides again on every change.
export function EventsScreen({ cubemeetId }: { cubemeetId: string }) {
  const rights = useRemovalRights(cubemeetId);
  const { view, items, concluded, rounds, outOfDate, refresh, retry } = useEvents(cubemeetId);
  const pull = usePullRefresh(() => {
    rights.reload();
    return refresh();
  });
  const [addingEvents, setAddingEvents] = useState(false);
  const [menuEvent, setMenuEvent] = useState<CubemeetEvent | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addRoundTo, setAddRoundTo] = useState<CubemeetEvent | null>(null);
  useRefreshOnReturn(refresh);

  const canChange = rights.canManage && !concluded;
  const roundsOf = (code: string) => rounds.filter((round) => round.eventCode === code);

  function reloadAll() {
    rights.reload();
    void refresh();
  }

  const change = useConfirmAction<Question>(
    async ({ kind, event }) => {
      const result =
        kind === "remove"
          ? await removeEvent(cubemeetId, event.code)
          : await setEventEnded(cubemeetId, event.code, kind === "end");
      if (!result.ok && result.stale) reloadAll();
      return result;
    },
    () => void refresh(),
  );

  function menuItems(event: CubemeetEvent): MenuItem[] {
    const own = roundsOf(event.code);
    const allDone = own.length > 0 && own.every((round) => round.status === "completed");
    const result: MenuItem[] = [];
    if (event.isEnded) {
      result.push({
        label: "Reopen event",
        icon: "lock-open",
        onPress: () => change.ask({ kind: "reopen", event }),
      });
    } else {
      result.push(
        { label: "Add round", icon: "add-circle", onPress: () => setAddRoundTo(event) },
        {
          label: "End event",
          icon: "flag",
          detail: allDone ? undefined : "Complete every round first.",
          disabled: !allDone,
          onPress: () => change.ask({ kind: "end", event }),
        },
      );
    }
    result.push({
      label: "Remove event",
      icon: "trash",
      danger: true,
      onPress: () => change.ask({ kind: "remove", event }),
    });
    return result;
  }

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
            onAddRound={canChange && !event.isEnded ? () => setAddRoundTo(event) : undefined}
            onMore={
              canChange
                ? () => {
                    setMenuEvent(event);
                    setMenuOpen(true);
                  }
                : undefined
            }
          />
        ))}
      </View>
    );
  }

  const kind = change.target?.kind ?? "end";
  const question = QUESTIONS[kind];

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
            onPress={() => setAddingEvents(true)}
          />
        ) : null
      }
    >
      {body}

      <AddEventsSheet
        visible={addingEvents}
        cubemeetId={cubemeetId}
        existingCodes={items.map((event) => event.code)}
        onClose={() => setAddingEvents(false)}
        onAdded={() => void refresh()}
      />
      {addRoundTo ? (
        <AddRoundSheet
          cubemeetId={cubemeetId}
          eventCode={addRoundTo.code}
          eventName={addRoundTo.name}
          nextNumber={roundsOf(addRoundTo.code).length + 1}
          onClose={() => setAddRoundTo(null)}
          onAdded={() => void refresh()}
          onStale={reloadAll}
        />
      ) : null}
      <ActionMenu
        visible={menuOpen}
        title={menuEvent?.name ?? ""}
        items={menuEvent ? menuItems(menuEvent) : []}
        onClose={() => setMenuOpen(false)}
      />
      <ConfirmDialog
        {...change.dialog}
        tone={kind === "remove" ? "danger" : "primary"}
        title={question.verb + " " + (change.target?.event.name ?? "") + "?"}
        message={question.message}
        confirmLabel={question.confirm}
      />
    </Screen>
  );
}
