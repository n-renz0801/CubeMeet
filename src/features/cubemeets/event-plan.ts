import { DEFAULT_FORMAT, DEFAULT_RULE, type QualifyRule, type RoundFormat } from "./rounds-api";
import { DEFAULT_SPARES } from "./spares-api";

// The events and rounds of a Cubemeet that is still being made.

export type PlannedRound = { format: RoundFormat; rule: QualifyRule; spares: number };

// One event chosen in the create flow, with the settings of each round in order.
export type EventPlan = {
  code: string;
  name: string;
  sortOrder: number;
  rounds: PlannedRound[];
};

// "3 rounds"
export function roundCount(count: number): string {
  return count + (count === 1 ? " round" : " rounds");
}

// Blindfolded events are ranked by best single.
function defaultFormat(code: string): RoundFormat {
  if (code === "333bf") return "bo5";
  if (code === "444bf" || code === "555bf") return "bo3";
  return DEFAULT_FORMAT;
}

export function newRound(code: string): PlannedRound {
  return { format: defaultFormat(code), rule: DEFAULT_RULE, spares: DEFAULT_SPARES };
}
