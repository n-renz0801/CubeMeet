import { useEffect, useState } from "react";

import { searchPeople, type Person } from "./friends-list-api";

export const MIN_SEARCH_LENGTH = 2;
const SEARCH_PAUSE_MS = 350;

export type PeopleSearch =
  | { kind: "none" }
  // Something is typed, but not enough to search everyone.
  | { kind: "short" }
  | { kind: "searching" }
  | { kind: "error" }
  | { kind: "found"; people: Person[] };

// Searches everyone by name or username, a moment after the last letter.
export function usePeopleSearch(query: string): { search: PeopleSearch; retry: () => void } {
  const [found, setFound] = useState<{ term: string; people: Person[] | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const term = query.trim();

  useEffect(() => {
    if (term.length < MIN_SEARCH_LENGTH) return;
    let active = true;
    const timer = setTimeout(() => {
      searchPeople(term)
        .catch(() => ({ ok: false as const }))
        .then((result) => {
          if (active) setFound({ term, people: result.ok ? result.people : null });
        });
    }, SEARCH_PAUSE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term, attempt]);

  function retry() {
    setFound(null);
    setAttempt((value) => value + 1);
  }

  let search: PeopleSearch;
  if (term.replace(/^@/, "") === "") search = { kind: "none" };
  else if (term.length < MIN_SEARCH_LENGTH) search = { kind: "short" };
  else if (found === null || found.term !== term) search = { kind: "searching" };
  else if (found.people === null) search = { kind: "error" };
  else search = { kind: "found", people: found.people };
  return { search, retry };
}
