import type { CubemeetEvent } from "../events-api";
import { roundLock, type Round } from "../rounds-api";

export type EventPart = "live" | "next" | "finished";

// Live: one of its rounds has started. It stays live between two rounds.
export function partOf(event: CubemeetEvent, rounds: Round[]): EventPart {
  if (event.isEnded) return "finished";
  return rounds.some((round) => round.eventCode === event.code && round.status !== "upcoming")
    ? "live"
    : "next";
}

const ORDER: EventPart[] = ["live", "next", "finished"];

// Live first, then what is up next, then what is finished; inside each the order of the catalog.
export function sortEvents(events: CubemeetEvent[], rounds: Round[]): CubemeetEvent[] {
  return ORDER.flatMap((part) => events.filter((event) => partOf(event, rounds) === part));
}

// Whether an event waits for the person looking: they have a solve to do in its live round, or they
// run it and its next round can start.
export function waitsForYou(
  event: CubemeetEvent,
  rounds: Round[],
  waiting: Set<string>,
  organizer: boolean,
): boolean {
  const own = rounds.filter((round) => round.eventCode === event.code);
  if (own.some((round) => waiting.has(round.id))) return true;
  return (
    organizer &&
    own.some(
      (round) =>
        round.number > 1 &&
        round.status === "upcoming" &&
        roundLock(round, rounds, "ongoing") === null,
    )
  );
}
