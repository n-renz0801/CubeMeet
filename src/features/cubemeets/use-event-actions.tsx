import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useConfirmAction } from "@/components/ui/use-confirm-action";

import { AddEventsSheet } from "./add-events-sheet";
import { AddRoundSheet } from "./add-round-sheet";
import { removeEvent, setEventEnded, type CubemeetEvent } from "./events-api";
import type { Round } from "./rounds-api";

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

// An event can end once all its rounds are Completed.
export function canEnd(event: CubemeetEvent, own: Round[]): boolean {
  return !event.isEnded && own.length > 0 && own.every((round) => round.status === "completed");
}

// What organizers do with the events of a Cubemeet: add events, add a round, end, reopen and remove.
// The events screen and the page of an Ongoing Cubemeet both use it. `overlays` holds the sheets
// and the question.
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

  const change = useConfirmAction<Question>(async ({ kind, event }) => {
    const result =
      kind === "remove"
        ? await removeEvent(cubemeetId, event.code)
        : await setEventEnded(cubemeetId, event.code, kind === "end");
    if (!result.ok && result.stale) onChanged();
    return result;
  }, onChanged);

  const kind = change.target?.kind ?? "end";
  const question = QUESTIONS[kind];

  const overlays = (
    <>
      <AddEventsSheet
        visible={addingEvents}
        cubemeetId={cubemeetId}
        existingCodes={events.map((event) => event.code)}
        onClose={() => setAddingEvents(false)}
        onAdded={onChanged}
      />
      {addRoundTo ? (
        <AddRoundSheet
          cubemeetId={cubemeetId}
          eventCode={addRoundTo.code}
          eventName={addRoundTo.name}
          nextNumber={rounds.filter((round) => round.eventCode === addRoundTo.code).length + 1}
          onClose={() => setAddRoundTo(null)}
          onAdded={onChanged}
          onStale={onChanged}
        />
      ) : null}
      <ConfirmDialog
        {...change.dialog}
        tone={kind === "remove" ? "danger" : "primary"}
        title={question.verb + " " + (change.target?.event.name ?? "") + "?"}
        message={question.message}
        confirmLabel={question.confirm}
      />
    </>
  );

  return {
    addEvents: () => setAddingEvents(true),
    addRound: (event: CubemeetEvent) => setAddRoundTo(event),
    ask: (next: Question["kind"], event: CubemeetEvent) => change.ask({ kind: next, event }),
    overlays,
  };
}
