import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ActionMenu, MenuButton } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

import { AddEventsSheet } from "./add-events-sheet";
import { EventIcon } from "./event-icon";
import type { CatalogEvent } from "./events-api";
import { OptionGroup, Stepper } from "./option-group";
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
import { DEFAULT_SPARES, MAX_SPARES } from "./spares-api";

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

// Blindfolded events are ranked by best single.
function defaultFormat(code: string): RoundFormat {
  if (code === "333bf") return "bo5";
  if (code === "444bf" || code === "555bf") return "bo3";
  return DEFAULT_FORMAT;
}

function newRound(code: string): PlannedRound {
  return { format: defaultFormat(code), rule: DEFAULT_RULE, spares: DEFAULT_SPARES };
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
  // The event whose "..." menu is open. It stays set while the menu slides away.
  const [optionsFor, setOptionsFor] = useState<EventPlan | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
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
    <View className="gap-4">
      <Text className="px-1 font-body text-base leading-6 text-gray-600">
        Optional. Scrambles are generated when you create the Cubemeet.
      </Text>

      {events.map((event) => (
        <Card key={event.code}>
          <View className="min-h-[56px] flex-row items-center gap-3 py-1.5 pl-4 pr-2">
            <EventIcon code={event.code} size={26} hidden />
            <Text
              accessibilityRole="header"
              className="flex-1 font-heading-extrabold text-lg text-ink"
            >
              {event.name}
            </Text>
            <MenuButton
              label={"More for " + event.name}
              onPress={() => {
                setOptionsFor(event);
                setOptionsOpen(true);
              }}
            />
          </View>
          {event.rounds.map((round, index) => {
            const advance = advanceText(event.rounds, index, "Everyone advances").text;
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={
                  [
                    event.name + " round " + (index + 1),
                    formatName(round.format),
                    advance,
                    plannedText(round),
                  ].join(", ") + ". Opens its settings."
                }
                onPress={() => setEditing({ code: event.code, index })}
                className="min-h-[60px] flex-row items-center gap-3 border-t border-ink/[0.08] px-4 py-2 active:bg-ink/5"
              >
                <View className="flex-1">
                  <Text className="font-body-medium text-base text-ink">
                    {"Round " + (index + 1) + " \u00b7 " + formatName(round.format)}
                  </Text>
                  <Text className="font-body text-sm text-gray-600">
                    {advance + ", " + plannedText(round)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Pressable>
            );
          })}
        </Card>
      ))}

      <Button label="Add events" icon="add" variant="tonal" large onPress={() => setAdding(true)} />

      <AddEventsSheet
        visible={adding}
        existingCodes={events.map((event) => event.code)}
        onClose={() => setAdding(false)}
        onPick={addPicked}
      />

      <Sheet
        visible={editing !== null}
        title={((editingEvent?.name ?? "") + " round " + ((editing?.index ?? 0) + 1)).trim()}
        onClose={() => setEditing(null)}
        footer={<Button label="Done" onPress={() => setEditing(null)} />}
      >
        <View className="gap-5">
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
          <View>
            <SectionHeading icon="shuffle" title="Spare scrambles" />
            <Stepper
              text={String(editingRound?.spares ?? DEFAULT_SPARES)}
              value={editingRound?.spares ?? DEFAULT_SPARES}
              min={0}
              max={MAX_SPARES}
              lessLabel="Fewer spares"
              moreLabel="More spares"
              onChange={(spares) => changeRound({ spares })}
            />
          </View>
          {canRemoveRound ? (
            <Button
              label="Remove round"
              icon="trash"
              variant="danger"
              onPress={() => {
                setRounds(editing.code, editingEvent.rounds.slice(0, -1));
                setEditing(null);
              }}
            />
          ) : null}
        </View>
      </Sheet>

      <ActionMenu
        visible={optionsOpen}
        title={optionsFor?.name ?? ""}
        onClose={() => setOptionsOpen(false)}
        items={[
          {
            label: "Add round",
            icon: "add-circle",
            onPress: () => {
              const event = events.find((item) => item.code === optionsFor?.code);
              if (event) setRounds(event.code, [...event.rounds, newRound(event.code)]);
            },
          },
          {
            label: "Remove event",
            icon: "trash",
            danger: true,
            onPress: () => onChange(events.filter((item) => item.code !== optionsFor?.code)),
          },
        ]}
      />
    </View>
  );
}
