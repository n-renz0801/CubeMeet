import type { CubemeetEvent } from "./events-api";
import { winnersOf } from "./live/podium";
import { countedOf, fetchRoundResults, resultText } from "./round-results-api";
import { hasAverage, roundsOf, type Round } from "./rounds-api";

export type Outcome = {
  event: CubemeetEvent;
  roundId: string;
  // Who came first in the last round. Empty when it was never finished.
  winners: string[];
  result: string;
};

export type MyOutcome = {
  event: CubemeetEvent;
  // The last round the person was in.
  roundId: string;
  place: number | null;
  // Everyone who took part in the event.
  of: number;
  result: string;
};

export type Outcomes = { all: Outcome[]; mine: MyOutcome[] };

// What came out of a finished Cubemeet: who won each event, and how the person looking did. Null when
// something could not be read.
export async function fetchOutcomes(
  events: CubemeetEvent[],
  rounds: Round[],
  myCodes: string[],
  myId: string | null,
): Promise<Outcomes | null> {
  // The last round of each event, and every round of my events.
  const needed = rounds.filter(
    (round) =>
      round.status !== "upcoming" &&
      (myCodes.includes(round.eventCode) || roundsOf(rounds, round.eventCode).at(-1) === round),
  );
  const read = await Promise.all(needed.map((round) => fetchRoundResults(round.id)));
  const rowsOf = new Map(
    needed.map((round, index) => {
      const result = read[index];
      return [round.id, result.ok ? result.rows : null];
    }),
  );
  if ([...rowsOf.values()].includes(null)) return null;

  const all: Outcome[] = [];
  const mine: MyOutcome[] = [];
  for (const event of events) {
    const own = roundsOf(rounds, event.code);
    const last = own.at(-1);
    if (!last) continue;
    const averaged = hasAverage(last.format);
    const first =
      last.status === "completed"
        ? winnersOf(rowsOf.get(last.id) ?? [], averaged).filter((row) => row.rank === 1)
        : [];
    all.push({
      event,
      roundId: last.id,
      winners: first.map((row) => row.name),
      result: first[0] ? resultText(first[0], averaged) : "",
    });

    if (!myCodes.includes(event.code)) continue;
    for (const round of [...own].reverse()) {
      const row = rowsOf.get(round.id)?.find((item) => item.profileId === myId);
      if (!row || countedOf(row).length === 0) continue;
      mine.push({
        event,
        roundId: round.id,
        place: row.rank,
        of: rowsOf.get(own[0].id)?.length ?? 0,
        result: resultText(row, hasAverage(round.format)),
      });
      break;
    }
  }
  return { all, mine };
}
