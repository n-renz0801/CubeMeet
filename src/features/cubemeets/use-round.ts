import { useCallback, useRef, useState } from "react";

import { fetchAdvancement, fetchStanding, type AdvancementRow } from "./advancement-api";
import { currentUserId, fetchStatus, type CubemeetStatus } from "./cubemeets-api";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchRegistration } from "./registration-api";
import { fetchRoundResults, type ResultRow } from "./round-results-api";
import { fetchRounds, roundLock, type Round } from "./rounds-api";
import { fetchScrambles, type ScrambleData } from "./scrambles-api";

// The Cubemeet around the round. It is read together with the round, so both always agree.
export type RoundFrame = {
  status: CubemeetStatus;
  events: CubemeetEvent[];
  rounds: Round[];
};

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
  // Why the round can't be used yet, or null.
  lock: string | null;
  // Nobody enters times before the round starts; after it ends only organizers do.
  canEnter: boolean;
  // The signed-in person.
  myId: string | null;
};

type Loaded = { frame: RoundFrame; view: RoundView | null };

const GONE: RoundView = {
  round: null,
  eventName: "",
  rows: [],
  showRule: false,
  qualifying: new Set(),
  review: null,
  organizer: false,
  isLast: false,
  scrambles: null,
  lock: null,
  canEnter: false,
  myId: null,
};

async function loadRound(cubemeetId: string, roundId: string | null): Promise<Loaded | null> {
  const none = Promise.resolve(null);
  const [status, rounds, events, registration, myId, results, advancement, standing, scrambles] =
    await Promise.all([
      fetchStatus(cubemeetId),
      fetchRounds(cubemeetId),
      fetchEvents(cubemeetId),
      fetchRegistration(cubemeetId),
      currentUserId().catch(() => null),
      roundId === null ? none : fetchRoundResults(roundId),
      roundId === null ? none : fetchAdvancement(roundId),
      roundId === null ? none : fetchStanding(roundId),
      roundId === null ? none : fetchScrambles(roundId),
    ]);
  if (status === null || !rounds.ok || !events.ok) return null;
  const frame = { status, rounds: rounds.items, events: events.items };
  if (roundId === null) return { frame, view: null };
  const round = rounds.items.find((item) => item.id === roundId) ?? null;
  // A removed round is "gone", not a failed load.
  if (round === null) return { frame, view: GONE };
  if (!results?.ok || !advancement?.ok || !standing?.ok) return null;

  const event = events.items.find((item) => item.code === round.eventCode);
  const mine = registration.ok ? registration.registration : null;
  const open = event !== undefined && !event.isEnded && status !== "concluded";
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

  const lock = roundLock(round, rounds.items, status);
  const started = lock === null && round.status !== "upcoming";
  const view: RoundView = {
    round,
    eventName: event?.name ?? "",
    rows,
    showRule,
    qualifying: new Set(qualifying),
    review: organizer && completed && hasNext ? advancement.rows : null,
    organizer,
    isLast: !hasNext,
    scrambles: organizer && scrambles?.ok ? scrambles.data : null,
    lock,
    canEnter:
      started && (organizer || (open && mine?.isRegistered === true && round.status === "ongoing")),
    myId,
  };
  return { frame, view };
}

// Reads one round. `load` is called directly after every change (the React Compiler is on, so a
// counter in an effect's dependencies is not a reliable trigger); only the newest read may change
// the screen. The views are kept per round, so going back to one shows it at once while it is read
// again, and one round never shows the people of another. `roundId` is null while the event has no
// round; the frame is read all the same.
export function useRound(
  cubemeetId: string,
  roundId: string | null,
  // Called with every frame that was read. Pass a stable function.
  onFrame?: (frame: RoundFrame) => void,
) {
  const [frame, setFrame] = useState<RoundFrame | null>(null);
  const [views, setViews] = useState<Record<string, RoundView>>({});
  // The round whose last read failed.
  const [failedId, setFailedId] = useState<string | null>(null);
  const latest = useRef(0);
  const key = roundId ?? "";

  const load = useCallback(() => {
    const call = ++latest.current;
    return loadRound(cubemeetId, roundId)
      .catch(() => null)
      .then((next) => {
        if (call !== latest.current) return;
        if (next) {
          const { view } = next;
          setFrame(next.frame);
          onFrame?.(next.frame);
          if (view) setViews((old) => ({ ...old, [key]: view }));
        }
        setFailedId(next === null ? key : null);
      });
  }, [cubemeetId, roundId, key, onFrame]);

  const retry = useCallback(() => {
    setFailedId(null);
    void load();
  }, [load]);

  return { frame, data: views[key] ?? null, failed: failedId === key, load, retry };
}
