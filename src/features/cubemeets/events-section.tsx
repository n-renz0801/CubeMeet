import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatusChip } from "@/components/ui/status-chip";
import { colors } from "@/theme/colors";

import type { CubemeetStatus } from "./cubemeets-api";
import { EventIcon } from "./event-icon";
import type { CubemeetEvent } from "./events-api";
import { roundSummary, type Round } from "./rounds-api";

export function openRound(cubemeetId: string, roundId: string) {
  router.push({ pathname: "/cubemeet-round", params: { id: cubemeetId, round: roundId } });
}

export function openEvents(cubemeetId: string) {
  router.push({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
}

// The round someone most likely wants from an event: the one being solved now, else the newest one
// with results, else the first.
function roundToOpen(rounds: Round[]): Round | null {
  return (
    rounds.find((round) => round.status === "ongoing") ??
    [...rounds].reverse().find((round) => round.status === "completed") ??
    rounds[0] ??
    null
  );
}

// The events on the Cubemeet page. Before the start one row says what will be competed in. Once it
// is Ongoing, each event is a row that opens its current round, or its latest results.
export function EventsSection({
  cubemeetId,
  status,
  events,
  rounds,
}: {
  cubemeetId: string;
  status: CubemeetStatus;
  // Null when they could not be read.
  events: CubemeetEvent[] | null;
  rounds: Round[];
}) {
  const title = status === "concluded" ? "Results" : "Events";
  const icon = status === "concluded" ? "trophy" : "grid";

  if (events === null || events.length === 0 || status === "upcoming") {
    const main =
      events === null
        ? "Couldn\u2019t load events"
        : events.length === 0
          ? "No events yet"
          : events.length + (events.length === 1 ? " event" : " events");
    const detail =
      events === null
        ? "Tap to open the list and try again."
        : events.map((event) => event.name).join(", ");
    return (
      <View>
        <SectionHeading icon={icon} title={title} />
        <Card>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[main, detail].filter(Boolean).join(". ") + ". Opens the events."}
            onPress={() => openEvents(cubemeetId)}
            className="min-h-[60px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5"
          >
            <View className="flex-1">
              <Text className="font-body-medium text-base text-ink">{main}</Text>
              {detail ? (
                <Text numberOfLines={3} className="font-body text-sm text-gray-600">
                  {detail}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        </Card>
      </View>
    );
  }

  return (
    <View>
      <SectionHeading
        icon={icon}
        title={title}
        action={{
          label: "See all",
          accessibilityLabel: "See all events and rounds",
          onPress: () => openEvents(cubemeetId),
        }}
      />
      <Card>
        {events.map((event, index) => {
          const own = rounds.filter((round) => round.eventCode === event.code);
          const target = roundToOpen(own);
          const live = status === "ongoing" && target?.status === "ongoing";
          const line = live
            ? "Round " + target.number + " of " + own.length
            : status === "concluded" && own.length > 0
              ? own.length + (own.length === 1 ? " round" : " rounds")
              : roundSummary(own, event.isEnded);
          return (
            <Pressable
              key={event.code}
              accessibilityRole="button"
              accessibilityLabel={
                event.name +
                ", " +
                line +
                (live ? ", ongoing" : "") +
                (target ? ". Opens round " + target.number + "." : ". Opens the events.")
              }
              onPress={() => (target ? openRound(cubemeetId, target.id) : openEvents(cubemeetId))}
              className={
                "min-h-[60px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5" +
                rowDivider(index === 0)
              }
            >
              <EventIcon code={event.code} size={26} hidden />
              <View className="flex-1">
                <Text className="font-body-medium text-base text-ink">{event.name}</Text>
                <Text className="font-body text-sm text-gray-600">{line}</Text>
              </View>
              {live ? <StatusChip status="ongoing" /> : null}
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}
