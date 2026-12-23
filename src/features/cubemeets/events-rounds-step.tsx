import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { AddEventsSheet } from "./add-events-sheet";
import { PillButton } from "./cubemeet-parts";
import { EventIcon } from "./event-icon";
import type { CatalogEvent } from "./events-api";
import { DEFAULT_FORMAT, formatName, ROUND_FORMATS, type RoundFormat } from "./rounds-api";
import { BottomSheet, OptionGroup } from "./rounds-parts";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const GRAY = "#5B6478";
const ERROR = "#C62828";

// One event chosen in the create flow, with the solve format of each round in order.
export type EventPlan = {
  code: string;
  name: string;
  sortOrder: number;
  rounds: RoundFormat[];
};

// Blindfolded events are ranked by best single.
function defaultFormat(code: string): RoundFormat {
  if (code === "333bf") return "bo5";
  if (code === "444bf" || code === "555bf") return "bo3";
  return DEFAULT_FORMAT;
}

// Step 2 of the create flow. Nothing is saved here: the screen holds the list until Save draft or
// Create Cubemeet.
export function EventsRoundsStep({
  events,
  onChange,
}: {
  events: EventPlan[];
  onChange: (events: EventPlan[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  // The round whose format sheet is open.
  const [editing, setEditing] = useState<{ code: string; index: number } | null>(null);
  const editingEvent = events.find((event) => event.code === editing?.code);

  function setRounds(code: string, rounds: RoundFormat[]) {
    onChange(events.map((event) => (event.code === code ? { ...event, rounds } : event)));
  }

  function addPicked(items: CatalogEvent[]) {
    const added = items.map((item) => ({ ...item, rounds: [defaultFormat(item.code)] }));
    onChange([...events, ...added].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  return (
    <View className="w-full max-w-[420px] self-center px-4 pb-2">
      <Text className="mb-3 mt-5 font-body text-sm text-gray-600">
        Optional. You can also add or change these later.
      </Text>

      <View className="gap-3">
        {events.map((event) => (
          <View key={event.code} style={CARD_SHADOW} className="rounded-2xl bg-card px-4 py-2">
            <View className="min-h-11 flex-row items-center gap-3">
              <EventIcon code={event.code} size={24} color={PRIMARY} hidden />
              <Text
                accessibilityRole="header"
                className="flex-1 font-heading-extrabold text-lg text-ink"
              >
                {event.name}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove " + event.name}
                onPress={() => onChange(events.filter((item) => item.code !== event.code))}
                className="h-11 w-11 items-center justify-center active:opacity-70"
              >
                <Ionicons name="trash" size={20} color={ERROR} />
              </Pressable>
            </View>

            {event.rounds.map((format, index) => (
              <View key={index} className="flex-row items-center border-t border-ink/[0.08]">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    event.name + " round " + (index + 1) + ", " + formatName(format)
                  }
                  onPress={() => setEditing({ code: event.code, index })}
                  className="min-h-12 flex-1 flex-row items-center gap-2 active:opacity-70"
                >
                  <Text className="flex-1 font-body-medium text-base text-ink">
                    {"Round " + (index + 1)}
                  </Text>
                  <Text className="font-body text-base text-gray-600">{formatName(format)}</Text>
                  <Ionicons name="chevron-forward" size={18} color={GRAY} />
                </Pressable>
                {index > 0 && index === event.rounds.length - 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Remove " + event.name + " round " + (index + 1)}
                    onPress={() => setRounds(event.code, event.rounds.slice(0, -1))}
                    className="h-11 w-11 items-center justify-center active:opacity-70"
                  >
                    <Ionicons name="close-circle" size={22} color={GRAY} />
                  </Pressable>
                ) : null}
              </View>
            ))}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Add round to " + event.name}
              onPress={() => setRounds(event.code, [...event.rounds, defaultFormat(event.code)])}
              className="min-h-11 flex-row items-center gap-2 border-t border-ink/[0.08] active:opacity-70"
            >
              <Ionicons name="add-circle" size={20} color={PRIMARY} />
              <Text className="font-body-medium text-base text-primary">Add round</Text>
            </Pressable>
          </View>
        ))}

        <PillButton label="Add events" icon="add" variant="tonal" onPress={() => setAdding(true)} />
      </View>

      <AddEventsSheet
        visible={adding}
        existingCodes={events.map((event) => event.code)}
        onClose={() => setAdding(false)}
        onPick={addPicked}
      />

      <BottomSheet
        visible={editing !== null}
        title={"Round " + ((editing?.index ?? 0) + 1)}
        closeLabel="Close solve format"
        onClose={() => setEditing(null)}
        footer={
          <PillButton
            label="Done"
            variant="primary"
            icon="checkmark"
            onPress={() => setEditing(null)}
          />
        }
      >
        <OptionGroup
          icon="stopwatch"
          title="Solve format"
          options={ROUND_FORMATS}
          value={editingEvent?.rounds[editing?.index ?? 0] ?? DEFAULT_FORMAT}
          disabled={false}
          onChange={(format) => {
            if (!editing || !editingEvent) return;
            setRounds(
              editing.code,
              editingEvent.rounds.map((item, index) => (index === editing.index ? format : item)),
            );
          }}
        />
      </BottomSheet>
    </View>
  );
}
