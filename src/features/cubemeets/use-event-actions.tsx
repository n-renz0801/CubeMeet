import { useState } from "react";

import { AddEventsSheet } from "./add-events-sheet";
import { AddRoundSheet } from "./add-round-sheet";
import type { CubemeetEvent } from "./events-api";
import type { Round } from "./rounds-api";

// What organizers do with the events of a Cubemeet: add events and add a round.
// `overlays` holds the sheets.
export function useEventActions({
  cubemeetId,
  events,
  rounds,
  onChanged,
}: {
  cubemeetId: string;
  events: CubemeetEvent[];
  rounds: Round[];
  // Something changed, or turned out to be out of date.
  onChanged: () => void;
}) {
  const [addingEvents, setAddingEvents] = useState(false);
  const [addRoundTo, setAddRoundTo] = useState<CubemeetEvent | null>(null);

  const overlays = (
    <>
      {addingEvents ? (
        <AddEventsSheet
          cubemeetId={cubemeetId}
          existingCodes={events.map((event) => event.code)}
          onClose={() => setAddingEvents(false)}
          onAdded={onChanged}
        />
      ) : null}
      {addRoundTo ? (
        <AddRoundSheet
          cubemeetId={cubemeetId}
          eventCode={addRoundTo.code}
          nextNumber={rounds.filter((round) => round.eventCode === addRoundTo.code).length + 1}
          onClose={() => setAddRoundTo(null)}
          onAdded={onChanged}
          onStale={onChanged}
        />
      ) : null}
    </>
  );

  return {
    addEvents: () => setAddingEvents(true),
    addRound: (event: CubemeetEvent) => setAddRoundTo(event),
    overlays,
  };
}
