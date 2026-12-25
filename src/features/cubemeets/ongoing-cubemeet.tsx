import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { BackHandler, Pressable, ScrollView, Text, View } from "react-native";

import { ActionBar, IconButton, type BarAction } from "@/components/ui/action-bar";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { colors } from "@/theme/colors";

import { dateTileOf } from "./cubemeet-parts";
import type { CubemeetRecord } from "./cubemeets-api";
import { formatDatesRow } from "./dates-model";
import { EventIcon } from "./event-icon";
import type { CubemeetEvent } from "./events-api";
import { formatLocation } from "./location-sheet";
import { RegisterAction } from "./register-action";
import { currentRound, type Round } from "./rounds-api";
import type { CubemeetPage } from "./use-cubemeet-page";
import { canEnd, useEventActions } from "./use-event-actions";
import type { RoundFrame } from "./use-round";
import { useRoundPanel } from "./use-round-panel";

function roundsOf(rounds: Round[], code: string): Round[] {
  return rounds.filter((round) => round.eventCode === code);
}

function isLive(rounds: Round[], code: string): boolean {
  return rounds.some((round) => round.eventCode === code && round.status === "ongoing");
}

// The event the page opens on: one that is being solved now, mine before others; else the first
// that has not ended.
function firstEvent(events: CubemeetEvent[], rounds: Round[], mine: string[]): string | null {
  const live = events.filter((event) => isLive(rounds, event.code));
  const open = events.filter((event) => !event.isEnded);
  const pick =
    live.find((event) => mine.includes(event.code)) ??
    live[0] ??
    open.find((event) => mine.includes(event.code)) ??
    open[0] ??
    events[0];
  return pick?.code ?? null;
}

type Ymd = { y: number; m: number; d: number };

function sameYmd(a: Ymd, b: Ymd): boolean {
  return a.y === b.y && a.m === b.m && a.d === b.d;
}

// The one quiet line about the Cubemeet itself. A tap shows its details, a second tap the rounds.
function AboutLine({
  cubemeet,
  open,
  onPress,
}: {
  cubemeet: CubemeetRecord;
  open: boolean;
  onPress: () => void;
}) {
  // One day is just "Dec 26"; several days keep both ends.
  const { startDate, endDate } = cubemeet.dates;
  const oneDay = startDate === null || endDate === null || sameYmd(startDate, endDate);
  const tile = dateTileOf(cubemeet.dates);
  const day =
    tile === null
      ? ""
      : oneDay
        ? tile.month + " " + tile.day
        : formatDatesRow(cubemeet.dates).title;
  const parts = [
    "Ongoing",
    day,
    cubemeet.location.type === "none" ? "" : formatLocation(cubemeet.location),
  ].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={parts.join(", ") + (open ? ". Back to the rounds." : ". Shows details.")}
      onPress={onPress}
      className="min-h-[44px] flex-row items-center gap-2 active:opacity-70"
    >
      <View className="h-2 w-2 rounded-full bg-go" />
      <Text numberOfLines={1} className="shrink font-body text-sm text-muted">
        {parts.join(" \u00b7 ")}
      </Text>
      <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
    </Pressable>
  );
}

// The events side by side. A green dot marks the ones being solved now.
function EventStrip({
  events,
  rounds,
  selected,
  onSelect,
  onAdd,
}: {
  events: CubemeetEvent[];
  rounds: Round[];
  selected: string | null;
  onSelect: (code: string) => void;
  // Set for people who may add events.
  onAdd?: () => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -16 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
    >
      {events.map((event) => {
        const on = event.code === selected;
        const live = isLive(rounds, event.code);
        return (
          <Pressable
            key={event.code}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={
              event.name + (live ? ", being solved now" : event.isEnded ? ", ended" : "")
            }
            onPress={() => onSelect(event.code)}
            style={on ? undefined : CARD_SHADOW}
            className={
              "h-11 flex-row items-center gap-2 rounded-full px-4 " +
              (on ? "bg-primary" : "bg-card active:bg-ink/5")
            }
          >
            <EventIcon
              code={event.code}
              size={20}
              color={on ? colors.onPrimary : colors.neutral}
              hidden
            />
            <Text
              className={
                "text-base " +
                (on ? "font-body-semibold text-on-primary" : "font-body-medium text-ink")
              }
            >
              {event.name}
            </Text>
            {live ? (
              <View className={"h-2 w-2 rounded-full " + (on ? "bg-on-primary" : "bg-go")} />
            ) : null}
          </Pressable>
        );
      })}
      {onAdd ? <IconButton icon="add" tone="blue" label="Add events" onPress={onAdd} /> : null}
    </ScrollView>
  );
}

// The page of an Ongoing Cubemeet: the event, its round, and the people in it with their times. All
// the rest is quiet: one line under the name for the details, and at the end of the page what
// organizers can do with the event and the Cubemeet.
export function OngoingCubemeet({
  page,
  about,
  manageActions,
  outOfDate,
  onRefresh,
  onConclude,
  onBack,
  children,
}: {
  page: CubemeetPage;
  // The details, registration and hosts cards.
  about: ReactNode;
  // What this person may do with the whole Cubemeet.
  manageActions: BarAction[];
  outOfDate: boolean;
  onRefresh: () => Promise<void>;
  // Set for the creator.
  onConclude?: () => void;
  onBack: () => void;
  // The dialogs of the page.
  children?: ReactNode;
}) {
  const { cubemeet, role, registration, myEventCodes } = page;
  // The events and rounds as last read with a round; until then the ones of the page.
  const [frame, setFrame] = useState<RoundFrame | null>(null);
  const events = frame?.events ?? page.events ?? [];
  const rounds = frame?.rounds ?? page.rounds;

  const [aboutOpen, setAboutOpen] = useState(false);
  // Kept while the page is open, so the view never jumps to another event by itself.
  const [chosen, setChosen] = useState(() => firstEvent(events, rounds, myEventCodes));
  // The rounds picked by hand, per event. Without one the page follows the current round.
  const [picked, setPicked] = useState<Record<string, string>>({});

  const event =
    events.find((item) => item.code === chosen) ??
    events.find((item) => item.code === firstEvent(events, rounds, myEventCodes)) ??
    null;
  const own = event === null ? [] : roundsOf(rounds, event.code);
  const round =
    own.find((item) => event !== null && item.id === picked[event.code]) ?? currentRound(own);

  const onFrame = useCallback(
    (next: RoundFrame) => {
      setFrame(next);
      // Concluded by someone else: the page itself changes.
      if (next.status !== "ongoing") void onRefresh();
    },
    [onRefresh],
  );

  function follow() {
    if (event) setPicked((old) => ({ ...old, [event.code]: "" }));
  }

  const panel = useRoundPanel({
    cubemeetId: cubemeet.id,
    roundId: round?.id ?? null,
    onFrame,
    onAdvanced: follow,
    onRemoved: () => {
      follow();
      void reloadAll();
    },
  });

  function reloadAll() {
    return Promise.all([onRefresh(), panel.load()]);
  }

  const actions = useEventActions({
    cubemeetId: cubemeet.id,
    events,
    rounds,
    onChanged: () => void reloadAll(),
  });
  const pull = usePullRefresh(reloadAll);

  // Back on the details goes to the rounds first.
  useFocusEffect(
    useCallback(() => {
      if (!aboutOpen) return;
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        setAboutOpen(false);
        return true;
      });
      return () => listener.remove();
    }, [aboutOpen]),
  );

  const runs = role !== "visitor";
  const allEnded = events.length > 0 && events.every((item) => item.isEnded);

  let footer: ReactNode = null;
  if (!runs && registration?.state === "open" && !registration.isRegistered) {
    footer = (
      <RegisterAction
        cubemeetId={cubemeet.id}
        events={events}
        variant="primary"
        onChanged={async () => {
          await reloadAll();
        }}
      />
    );
  } else if (aboutOpen) {
    footer = null;
  } else if (panel.footer) {
    footer = panel.footer;
  } else if (runs && event === null) {
    footer = <Button label="Add events" icon="add" onPress={actions.addEvents} />;
  } else if (runs && event !== null && !event.isEnded && own.length === 0) {
    footer = <Button label="Add round" icon="add" onPress={() => actions.addRound(event)} />;
  } else if (runs && event !== null && canEnd(event, own)) {
    footer = (
      <Button
        label={"End " + event.name}
        icon="flag"
        variant="tonal"
        large
        onPress={() => actions.ask("end", event)}
      />
    );
  } else if (onConclude && allEnded) {
    footer = <Button label="Conclude Cubemeet" icon="checkmark" onPress={onConclude} />;
  }

  const eventActions: BarAction[] = [];
  if (runs && event !== null) {
    if (event.isEnded) {
      eventActions.push({
        label: "Reopen " + event.name,
        icon: "lock-open",
        onPress: () => actions.ask("reopen", event),
      });
    }
    eventActions.push({
      label: "Remove " + event.name,
      icon: "trash",
      danger: true,
      onPress: () => actions.ask("remove", event),
    });
  }
  const end = runs ? (
    <View className="gap-1 pt-6">
      {eventActions.length > 0 ? (
        <>
          <Text className="px-1 font-body-medium text-sm text-muted">Event</Text>
          <ActionBar actions={eventActions} />
        </>
      ) : null}
      <Text className="mt-2 px-1 font-body-medium text-sm text-muted">Cubemeet</Text>
      <ActionBar actions={manageActions} />
    </View>
  ) : null;

  const addRound =
    runs && event !== null && !event.isEnded ? (
      <IconButton
        icon="add"
        tone="blue"
        label={"Add a round to " + event.name}
        onPress={() => actions.addRound(event)}
      />
    ) : null;

  let body: ReactNode;
  if (page.events === null && frame === null) {
    body = <ErrorBlock title={"Couldn\u2019t load events"} onRetry={() => void reloadAll()} />;
  } else if (event === null) {
    body = (
      <StateBlock
        icon="cube"
        title="No events yet"
        line={
          runs
            ? "Add the events people can compete in."
            : "The organizers haven\u2019t added events yet."
        }
      />
    );
  } else {
    body = (
      <View className="gap-3">
        <EventStrip
          events={events}
          rounds={rounds}
          selected={event.code}
          onSelect={setChosen}
          onAdd={runs ? actions.addEvents : undefined}
        />
        {own.length > 1 ? (
          <View className="flex-row items-center gap-1">
            <View className="flex-1">
              <SegmentedControl
                options={own.map((item) => ({
                  key: item.id,
                  label: (own.length > 4 ? "R" : "Round ") + item.number,
                }))}
                value={round?.id ?? null}
                onChange={(id) => setPicked((old) => ({ ...old, [event.code]: id }))}
              />
            </View>
            {addRound}
          </View>
        ) : null}
        {panel.summary ? (
          <View className="min-h-[32px] flex-row items-center">
            <View className="flex-1">{panel.summary}</View>
            {own.length === 1 ? addRound : null}
          </View>
        ) : null}
        {own.length === 0 ? (
          <StateBlock
            icon="layers"
            title="No rounds yet"
            line={runs ? "Add the first round of this event." : "Rounds show up here."}
          />
        ) : (
          panel.body
        )}
      </View>
    );
  }

  const list = aboutOpen || event === null ? undefined : panel.list;

  return (
    <Screen
      title={cubemeet.name.trim() || "Untitled Cubemeet"}
      onBack={aboutOpen ? () => setAboutOpen(false) : onBack}
      headerContent={
        <AboutLine cubemeet={cubemeet} open={aboutOpen} onPress={() => setAboutOpen(!aboutOpen)} />
      }
      footer={footer}
      outOfDate={outOfDate || panel.outOfDate}
      list={list ? { ...list, end } : undefined}
      scrollKey={aboutOpen ? "about" : "rounds"}
      {...pull}
    >
      {aboutOpen ? (
        <View className="gap-6">
          {runs ? <ActionBar actions={manageActions} /> : null}
          {about}
        </View>
      ) : (
        <>
          {body}
          {list ? null : end}
        </>
      )}
      {panel.overlays}
      {actions.overlays}
      {children}
    </Screen>
  );
}
