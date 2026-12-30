import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";

import { AddEventsSheet } from "./add-events-sheet";
import { EventIcon } from "./event-icon";
import { newRound, roundCount, type EventPlan } from "./event-plan";
import type { CatalogEvent } from "./events-api";
import { PlannedRoundsSheet } from "./planned-rounds-sheet";
import { Presence } from "@/components/ui/presence";
import { colors } from "@/theme/colors";

// Step 2 of making a Cubemeet. Nothing is saved here: the form holds the list until Save draft or
// Create Cubemeet.
export function EventsRoundsStep({
  events,
  onChange,
}: {
  events: EventPlan[];
  onChange: (events: EventPlan[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  // The event whose rounds are open.
  const [openCode, setOpenCode] = useState<string | null>(null);
  const opened = events.find((event) => event.code === openCode);

  function changePicked(added: CatalogEvent[], removedCodes: string[]) {
    const kept = events.filter((event) => !removedCodes.includes(event.code));
    const fresh = added.map((item) => ({ ...item, rounds: [newRound(item.code)] }));
    onChange([...kept, ...fresh].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  return (
    <View className="gap-6">
      {events.length > 0 ? (
        <View>
          {events.map((event, index) => (
            <ListRow
              key={event.code}
              symbol={<EventIcon code={event.code} size={24} color={colors.primary} hidden />}
              title={event.name}
              detail={roundCount(event.rounds.length)}
              onPress={() => setOpenCode(event.code)}
              last={index === events.length - 1}
            />
          ))}
        </View>
      ) : null}
      <Button
        label="Add events"
        icon="plus"
        variant="tonal"
        large
        onPress={() => setAdding(true)}
      />

      <Presence>
        {adding ? (
          <AddEventsSheet
            existingCodes={events.map((event) => event.code)}
            onClose={() => setAdding(false)}
            onPick={changePicked}
          />
        ) : null}
      </Presence>
      <Presence>
        {opened ? (
          <PlannedRoundsSheet
            event={opened}
            onClose={() => setOpenCode(null)}
            onChange={(rounds) =>
              onChange(events.map((event) => (event === opened ? { ...event, rounds } : event)))
            }
            onRemove={() => onChange(events.filter((event) => event !== opened))}
          />
        ) : null}
      </Presence>
    </View>
  );
}
