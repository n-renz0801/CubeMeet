import { useCallback, useRef, useState } from "react";

import { fetchAdvancement, fetchStanding, type AdvancementRow } from "./advancement-api";
import { fetchEvents } from "./events-api";
import { fetchRegistration } from "./registration-api";
import { fetchRoundResults, type ResultRow } from "./round-results-api";
import { fetchRounds, type Round } from "./rounds-api";
import { fetchScrambles, type ScrambleData } from "./scrambles-api";

export type RoundView = {
  // Null when the round was removed.
  round: Round | null;
  eventName: string;
  rows: ResultRow[];
  // Round 1 always shows who advances; a later round once it has a next round or its own rule.
  showRule: boolean;
  qualifying: Set<string>;
  // Set only for organizers on a Completed round that has a next round.
  review: AdvancementRow[] | null;
  // The signed-in person may run this round now (an ended event is locked).
  organizer: boolean;
  // Only the last round of an event can be removed.
  isLast: boolean;
  // Organizers only.
  scrambles: ScrambleData | null;
  // Organizers always; a participant only while the round is Ongoing.
  canEnter: boolean;
};

async function loadRound(cubemeetId: string, roundId: string): Promise<RoundView | null> {
  const [rounds, events, results, registration, advancement, standing, scrambles] =
    await Promise.all([
      fetchRounds(cubemeetId),
      fetchEvents(cubemeetId),
      fetchRoundResults(roundId),
      fetchRegistration(cubemeetId),
      fetchAdvancement(roundId),
      fetchStanding(roundId),
      fetchScrambles(roundId),
    ]);
  if (!rounds.ok || !events.ok) return null;
  const round = rounds.items.find((item) => item.id === roundId) ?? null;
  // A removed round is "gone", not a failed load.
  if (round === null) {
    return {
      round,
      eventName: "",
      rows: [],
      showRule: false,
      qualifying: new Set(),
      review: null,
      organizer: false,
      isLast: false,
      scrambles: null,
      canEnter: false,
    };
  }
  if (!results.ok || !advancement.ok || !standing.ok) return null;

  const event = events.items.find((item) => item.code === round.eventCode);
  const mine = registration.ok ? registration.registration : null;
  const open = event !== undefined && !event.isEnded && mine?.state !== "concluded";
  const organizer = open && mine?.canManage === true;
  const hasNext = rounds.items.some(
    (item) => item.eventCode === round.eventCode && item.number === round.number + 1,
  );
  const completed = round.status === "completed";
  const showRule = round.number === 1 || round.rule.method !== "all" || hasNext;
  const place = standing.byProfile;

  // Until the round is Completed, unfinished results are numbered too. A Completed round with a
  // next round keeps that numbering, so missing solves don't remove anyone from the order.
  const rows =
    !completed || hasNext
      ? results.rows
          .map((row) => ({ ...row, rank: place.get(row.profileId)?.rank ?? null }))
          .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity))
      : results.rows;

  let qualifying: string[] = [];
  if (showRule && completed) {
    qualifying = advancement.rows
      .filter((row) => (round.advancementConfirmed ? row.suggested : row.qualifies))
      .map((row) => row.profileId);
  } else if (showRule) {
    qualifying = rows
      .filter((row) => place.get(row.profileId)?.qualifies)
      .map((row) => row.profileId);
  }

  return {
    round,
    eventName: event?.name ?? "",
    rows,
    showRule,
    qualifying: new Set(qualifying),
    review: organizer && completed && hasNext ? advancement.rows : null,
    organizer,
    isLast: !hasNext,
    scrambles: organizer && scrambles.ok ? scrambles.data : null,
    canEnter: organizer || (open && mine?.isRegistered === true && round.status === "ongoing"),
  };
}

// Reads one round. `load` is called directly after every change (the React Compiler is on, so a
// counter in an effect's dependencies is not a reliable trigger); only the newest read may change
// the screen.
export function useRound(cubemeetId: string, roundId: string) {
  const [data, setData] = useState<RoundView | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const load = useCallback(() => {
    const call = ++latest.current;
    return loadRound(cubemeetId, roundId)
      .catch(() => null)
      .then((next) => {
        if (call !== latest.current) return;
        if (next) setData(next);
        setFailed(next === null);
      });
  }, [cubemeetId, roundId]);

  const retry = useCallback(() => {
    setFailed(false);
    setData(null);
    void load();
  }, [load]);

  return { data, failed, load, retry };
}
