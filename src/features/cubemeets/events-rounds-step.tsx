import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { AddEventsSheet } from "./add-events-sheet";
import { PillButton } from "./cubemeet-parts";
import { EventIcon } from "./event-icon";
import type { CatalogEvent } from "./events-api";
import { QualificationPicker } from "./qualification-picker";
import {
  DEFAULT_FORMAT,
  DEFAULT_RULE,
  FORMAT_ATTEMPTS,
  formatName,
  ROUND_FORMATS,
  ruleText,
  type QualifyRule,
  type RoundFormat,
} from "./rounds-api";
import { BottomSheet, OptionGroup } from "./rounds-parts";
import { DEFAULT_SPARES, MAX_SPARES } from "./spares-api";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const GRAY = "#5B6478";
const ERROR = "#C62828";

export type PlannedRound = { format: RoundFormat; rule: QualifyRule; spares: number };

// One event chosen in the create flow, with the settings of each round in order.
export type EventPlan = {
  code: string;
  name: string;
  sortOrder: number;
  rounds: PlannedRound[];
};

// The number of scrambles follows the solve format and cannot be edited; spares can.
export function plannedText(round: PlannedRound): string {
  const count = FORMAT_ATTEMPTS[round.format];
  return (
    count +
    (count === 1 ? " scramble" : " scrambles") +
    " + " +
    round.spares +
    (round.spares === 1 ? " spare" : " spares")
  );
}

// Blindfolded events are ranked by best single.
function defaultFormat(code: string): RoundFormat {
  if (code === "333bf") return "bo5";
  if (code === "444bf" || code === "555bf") return "bo3";
  return DEFAULT_FORMAT;
}

function newRound(code: string): PlannedRound {
  return { format: defaultFormat(code), rule: DEFAULT_RULE, spares: DEFAULT_SPARES };
}

function SpareStepper({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  function button(icon: "add" | "remove", label: string, next: number) {
    const disabled = next < 0 || next > MAX_SPARES;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(next)}
        className={
          "h-[44px] w-[44px] items-center justify-center rounded-full bg-primary/10 active:bg-primary/20" +
          (disabled ? " opacity-40" : "")
        }
      >
        <Ionicons name={icon} size={22} color={PRIMARY} />
      </Pressable>
    );
  }

  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Ionicons name="shuffle" size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          Spare scrambles
        </Text>
      </View>
      <View
        style={CARD_SHADOW}
        className="flex-row items-center justify-between rounded-2xl bg-card px-4 py-2"
      >
        {button("remove", "Fewer spares", value - 1)}
        <Text accessibilityLiveRegion="polite" className="font-heading-extrabold text-lg text-ink">
          {value}
        </Text>
        {button("add", "More spares", value + 1)}
      </View>
    </View>
  );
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
  // The round whose settings sheet is open.
  const [editing, setEditing] = useState<{ code: string; index: number } | null>(null);
  const editingEvent = events.find((event) => event.code === editing?.code);
  const editingRound = editingEvent?.rounds[editing?.index ?? 0];

  function setRounds(code: string, rounds: PlannedRound[]) {
    onChange(events.map((event) => (event.code === code ? { ...event, rounds } : event)));
  }

  function changeRound(change: Partial<PlannedRound>) {
    if (!editing || !editingEvent) return;
    setRounds(
      editing.code,
      editingEvent.rounds.map((item, index) =>
        index === editing.index ? { ...item, ...change } : item,
      ),
    );
  }

  function addPicked(items: CatalogEvent[]) {
    const added = items.map((item) => ({ ...item, rounds: [newRound(item.code)] }));
    onChange([...events, ...added].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  return (
    <View className="w-full max-w-[420px] self-center px-4 pb-2">
      <Text className="mb-3 mt-5 font-body text-sm text-gray-600">
        Optional. Scrambles are generated when you create the Cubemeet.
      </Text>

      <View className="gap-3">
        {events.map((event) => (
          <View key={event.code} style={CARD_SHADOW} className="rounded-2xl bg-card px-4 py-2">
            <View className="min-h-[44px] flex-row items-center gap-3">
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
                className="h-[44px] w-[44px] items-center justify-center active:opacity-70"
              >
                <Ionicons name="trash" size={20} color={ERROR} />
              </Pressable>
            </View>

            {event.rounds.map((round, index) => (
              <View key={index} className="flex-row items-center border-t border-ink/[0.08]">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    event.name +
                    " round " +
                    (index + 1) +
                    ", " +
                    formatName(round.format) +
                    ", " +
                    ruleText(round.rule) +
                    ", " +
                    plannedText(round)
                  }
                  onPress={() => setEditing({ code: event.code, index })}
                  className="min-h-[48px] flex-1 flex-row items-center gap-2 py-2 active:opacity-70"
                >
                  <View className="flex-1">
                    <Text className="font-body-medium text-base text-ink">
                      {"Round " + (index + 1) + " \u00b7 " + formatName(round.format)}
                    </Text>
                    <Text className="font-body text-sm text-gray-600">{ruleText(round.rule)}</Text>
                    <Text className="font-body text-sm text-gray-600">{plannedText(round)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={GRAY} />
                </Pressable>
                {index > 0 && index === event.rounds.length - 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Remove " + event.name + " round " + (index + 1)}
                    onPress={() => setRounds(event.code, event.rounds.slice(0, -1))}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-70"
                  >
                    <Ionicons name="close-circle" size={22} color={GRAY} />
                  </Pressable>
                ) : null}
              </View>
            ))}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Add round to " + event.name}
              onPress={() => setRounds(event.code, [...event.rounds, newRound(event.code)])}
              className="min-h-[44px] flex-row items-center gap-2 border-t border-ink/[0.08] active:opacity-70"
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
        closeLabel="Close round settings"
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
          value={editingRound?.format ?? DEFAULT_FORMAT}
          disabled={false}
          onChange={(format) => changeRound({ format })}
        />
        <QualificationPicker
          value={editingRound?.rule ?? DEFAULT_RULE}
          disabled={false}
          onChange={(rule) => changeRound({ rule })}
        />
        <SpareStepper
          value={editingRound?.spares ?? DEFAULT_SPARES}
          onChange={(spares) => changeRound({ spares })}
        />
      </BottomSheet>
    </View>
  );
}
