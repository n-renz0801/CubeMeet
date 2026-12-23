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

// The line that says who goes on from a round. A rule the organizer changed is always shown (and
// marked `custom`); with the default rule the last round just reads "Final".
export function advanceText(
  rounds: PlannedRound[],
  index: number,
  everyone: string,
): { text: string; custom: boolean } {
  const text = ruleText(rounds[index].rule);
  if (text !== ruleText(DEFAULT_RULE)) return { text, custom: true };
  return { text: index === rounds.length - 1 ? "Final" : everyone, custom: false };
}

// The scramble line shared by all these rounds, or null when they differ.
export function sharedPlannedText(rounds: PlannedRound[]): string | null {
  const texts = new Set(rounds.map(plannedText));
  return texts.size === 1 ? [...texts][0] : null;
}

// A red action row inside a sheet.
function RemoveRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="mb-4 min-h-[52px] flex-row items-center justify-center gap-2 bg-error/10 active:bg-error/20"
      style={{ borderRadius: 10, borderCurve: "continuous" }}
    >
      <Ionicons name="trash" size={20} color={ERROR} />
      <Text className="font-body-semibold text-base text-error">{label}</Text>
    </Pressable>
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
  // The event whose options sheet is open.
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  const optionsEvent = events.find((event) => event.code === optionsFor);
  // Only the last round can be removed, and never the first.
  const canRemoveRound =
    editing !== null &&
    editingEvent !== undefined &&
    editing.index > 0 &&
    editing.index === editingEvent.rounds.length - 1;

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

      <View className="gap-4">
        {events.map((event) => {
          const shared = sharedPlannedText(event.rounds);
          const count = event.rounds.length;
          const summary =
            count +
            (count === 1 ? " round" : " rounds") +
            (shared ? " \u00b7 " + shared + (count > 1 ? " each" : "") : "");

          return (
            <View key={event.code} style={CARD_SHADOW} className="rounded-2xl bg-card px-4 pt-4">
              <View className="flex-row items-center gap-3 pb-3">
                <View
                  className="h-[44px] w-[44px] items-center justify-center bg-primary/10"
                  style={{ borderRadius: 10, borderCurve: "continuous" }}
                >
                  <EventIcon code={event.code} size={24} color={PRIMARY} hidden />
                </View>
                <View className="flex-1">
                  <Text
                    accessibilityRole="header"
                    className="font-heading-extrabold text-lg text-ink"
                  >
                    {event.name}
                  </Text>
                  <Text className="font-body text-sm text-gray-600">{summary}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Options for " + event.name}
                  onPress={() => setOptionsFor(event.code)}
                  className="-mr-2 h-[44px] w-[44px] items-center justify-center rounded-full active:bg-ink/10"
                >
                  <Ionicons name="ellipsis-horizontal" size={20} color={GRAY} />
                </Pressable>
              </View>

              {event.rounds.map((round, index) => {
                const advance = advanceText(event.rounds, index, "Everyone advances");
                return (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    accessibilityLabel={
                      event.name +
                      " round " +
                      (index + 1) +
                      ", " +
                      formatName(round.format) +
                      ", " +
                      advance.text +
                      ", " +
                      plannedText(round)
                    }
                    onPress={() => setEditing({ code: event.code, index })}
                    className="min-h-[64px] flex-row items-center gap-3 border-t border-ink/[0.08] py-3 active:opacity-70"
                  >
                    <View className="w-[44px] items-center">
                      <View className="h-[28px] w-[28px] items-center justify-center rounded-full bg-surface">
                        <Text className="font-body-semibold text-sm text-ink">{index + 1}</Text>
                      </View>
                    </View>
                    <View className="flex-1">
                      <Text className="font-body-medium text-base text-ink">
                        {formatName(round.format)}
                      </Text>
                      <Text
                        className={
                          advance.custom
                            ? "font-body-medium text-sm text-primary"
                            : "font-body text-sm text-gray-600"
                        }
                      >
                        {advance.text}
                      </Text>
                      {shared ? null : (
                        <Text className="font-body text-sm text-gray-600">
                          {plannedText(round)}
                        </Text>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={GRAY} />
                  </Pressable>
                );
              })}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Add round to " + event.name}
                onPress={() => setRounds(event.code, [...event.rounds, newRound(event.code)])}
                className="min-h-[52px] flex-row items-center gap-3 border-t border-ink/[0.08] active:opacity-70"
              >
                <View className="w-[44px] items-center">
                  <Ionicons name="add-circle" size={28} color={PRIMARY} />
                </View>
                <Text className="font-body-semibold text-base text-primary">Add round</Text>
              </Pressable>
            </View>
          );
        })}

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
        {canRemoveRound ? (
          <RemoveRow
            label="Remove round"
            onPress={() => {
              setRounds(editing.code, editingEvent.rounds.slice(0, -1));
              setEditing(null);
            }}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={optionsFor !== null}
        title={optionsEvent?.name ?? ""}
        closeLabel="Close event options"
        onClose={() => setOptionsFor(null)}
        footer={<PillButton label="Cancel" variant="tonal" onPress={() => setOptionsFor(null)} />}
      >
        <RemoveRow
          label="Remove event"
          onPress={() => {
            onChange(events.filter((item) => item.code !== optionsFor));
            setOptionsFor(null);
          }}
        />
      </BottomSheet>
    </View>
  );
}
