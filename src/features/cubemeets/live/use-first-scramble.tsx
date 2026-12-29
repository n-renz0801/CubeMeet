import { useState, type ReactElement } from "react";

import { ScrambleGenerator } from "../scramble-generator";
import { FORMAT_ATTEMPTS, type Round } from "../rounds-api";
import { addScrambles, fetchScrambles, replaceScramble, type ScrambleData } from "../scrambles-api";

type Making = {
  roundId: string;
  eventCode: string;
  count: number;
  finish: (problem: string | null) => void;
};

export const hasFirstScramble = (data: ScrambleData) =>
  data.items.some((item) => item.attempt === 1 && item.profileId === null);

// Puts another scramble in the first place of a round whose start was undone: a spare, or when there is
// none left, one the phone makes. `maker` is the hidden part that makes it; keep it in the page.
export function useFirstScramble(): {
  replace: (round: Round) => Promise<string | null>;
  maker: ReactElement | null;
} {
  const [making, setMaking] = useState<Making | null>(null);

  // What went wrong, or null.
  async function replace(round: Round): Promise<string | null> {
    const first = await replaceScramble(round.id, 1);
    if (first.ok || first.noScramble) return null;
    if (!first.noSpare) return first.message;
    const list = await fetchScrambles(round.id);
    if (!list.ok) return "Couldn\u2019t load the scrambles. Check your connection and try again.";
    // Without a first scramble there was nothing to see.
    if (!hasFirstScramble(list.data)) return null;
    // New scrambles fill the solves that have none before one is left as the spare.
    const filled = list.data.items.filter((item) => item.attempt !== null && !item.profileId);
    const count = Math.max(0, FORMAT_ATTEMPTS[round.format] - filled.length) + 1;
    const problem = await new Promise<string | null>((finish) => {
      setMaking({ roundId: round.id, eventCode: round.eventCode, count, finish });
    });
    setMaking(null);
    if (problem !== null) return problem;
    const second = await replaceScramble(round.id, 1);
    return second.ok ? null : second.message;
  }

  const maker = making ? (
    <ScrambleGenerator
      eventCode={making.eventCode}
      count={making.count}
      onDone={(list) => {
        void addScrambles(making.roundId, list.join("\n")).then((result) =>
          making.finish(result.ok ? null : result.message),
        );
      }}
      onError={(reason) =>
        making.finish("There is no spare, and making a new scramble failed: " + reason)
      }
    />
  ) : null;

  return { replace, maker };
}
