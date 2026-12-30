import { shortPlace } from "@/features/cubemeets/meet-row";
import { ordinal } from "@/features/cubemeets/live/names";
import { dayOf } from "@/features/cubemeets/when-text";

import type { HomeMeet } from "./home-api";

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(date: Date): number {
  return Math.round(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / DAY_MS,
  );
}

// "Today", "Tomorrow", "In 14 days", or null without a date.
export function untilText({ dates }: HomeMeet): string | null {
  const start = dates.startDate;
  if (!start) return null;
  const days = dayNumber(new Date(start.y, start.m - 1, start.d)) - dayNumber(new Date());
  // A Cubemeet of more days that has begun and was not started yet.
  if (days <= 0) return "Today";
  return days === 1 ? "Tomorrow" : "In " + days + " days";
}

export function endedText({ finishedAt }: HomeMeet): string {
  if (finishedAt === null) return "Ended";
  const days = dayNumber(new Date()) - dayNumber(new Date(finishedAt));
  return days <= 0 ? "Ended today" : days === 1 ? "Ended yesterday" : "Ended " + days + " days ago";
}

export function placesLeft({ capacity, goingCount }: HomeMeet): string | null {
  if (capacity === null || goingCount === null) return null;
  const left = Math.max(0, capacity - goingCount);
  return left === 1 ? "1 place left" : left + " places left";
}

// "Round 1 is open", "3x3 Round 2", or null between the rounds.
export function roundText({ liveRounds }: HomeMeet): string | null {
  if (liveRounds.some((round) => round.first)) return "Round 1 is open";
  const [round] = liveRounds;
  return round ? round.eventName + " " + round.round : null;
}

// The most useful thing to know before you join.
export function joinText(meet: HomeMeet): string | null {
  const live = meet.status === "ongoing" ? roundText(meet) : null;
  if (live !== null) return live;
  const left = placesLeft(meet);
  if (left !== null) return left;
  if (meet.deadline !== null) return "Open until " + dayOf(meet.deadline);
  if (meet.goingCount === null) {
    // Without an account: nothing about people.
    const { eventNames } = meet;
    if (eventNames.length === 0) return null;
    return eventNames.length <= 3 ? eventNames.join(", ") : eventNames.length + " events";
  }
  return meet.goingCount === 0 ? "Nobody yet" : meet.goingCount + " going";
}

export function cameText({ came }: HomeMeet): string | null {
  return came && "You came " + ordinal(came.place) + " in " + came.eventName;
}

// The line of a row under Also live: "Online, 2 of 5 solves in".
export function liveRowText(meet: HomeMeet): string {
  const { myRound, place } = meet;
  let state = roundText(meet);
  if (myRound && (place === "waits" || place === "in")) {
    const { solves, required } = myRound;
    if (solves < required) {
      if (place === "waits") state = solves + " of " + required + " solves in";
    } else {
      state = required === 1 ? "your solve is in" : "all " + required + " solves in";
    }
  }
  const parts = [shortPlace(meet.location), state].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(", ") : "Live now";
}
