import { useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { PersonRow, type RowPerson } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";

import { searchPeople, type Person } from "./friends-list-api";

const MIN_SEARCH_LENGTH = 2;
const SEARCH_PAUSE_MS = 350;

type SearchState = { term: string; people: Person[] | null };

function toRow(person: Person): RowPerson {
  return {
    id: person.id,
    name: person.displayName,
    username: person.username ?? "",
    avatarPath: person.avatarPath,
  };
}

// Choosing a person, the same everywhere (add an organizer, transfer a Cubemeet or a community,
// invite to a community). The caller draws the search field, because it sits in a sheet or on a
// page, and passes its text here. Friends are always listed, filtered by the text; everyone else is
// searched from two letters on.
export function PeoplePicker({
  query,
  friends,
  excludeId,
  emptyLine,
  renderRight,
  onChoose,
  spokenExtra,
}: {
  query: string;
  // Null while they load, "error" when they could not (everyone can still be searched).
  friends: Person[] | null | "error";
  // The signed-in person, who can't pick themselves.
  excludeId?: string;
  // What to do when there are no friends yet, for example "Search by name to invite anyone."
  emptyLine: string;
  // The action or the state at the right of a person.
  renderRight?: (person: RowPerson) => ReactNode;
  // Makes the whole row the choice.
  onChoose?: (person: RowPerson) => void;
  spokenExtra?: (person: RowPerson) => string;
}) {
  const [found, setFound] = useState<SearchState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const trimmed = query.trim();
  const term = trimmed.toLowerCase();

  useEffect(() => {
    if (trimmed.length < MIN_SEARCH_LENGTH) return;
    let active = true;
    const timer = setTimeout(() => {
      searchPeople(trimmed)
        .catch(() => ({ ok: false as const }))
        .then((result) => {
          if (active) setFound({ term: trimmed, people: result.ok ? result.people : null });
        });
    }, SEARCH_PAUSE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmed, attempt]);

  function retrySearch() {
    setFound(null);
    setAttempt((value) => value + 1);
  }

  const friendList = Array.isArray(friends) ? friends.filter((p) => p.id !== excludeId) : [];
  const friendIds = new Set(friendList.map((person) => person.id));
  const shownFriends = friendList.filter(
    (person) =>
      term === "" ||
      person.displayName.toLowerCase().includes(term) ||
      (person.username ?? "").includes(term),
  );
  const searchable = trimmed.length >= MIN_SEARCH_LENGTH;
  const settled = searchable && found !== null && found.term === trimmed ? found : null;
  const everyone = (settled?.people ?? []).filter(
    (person) => person.id !== excludeId && !friendIds.has(person.id),
  );

  function rowsOf(people: Person[]) {
    return (
      <Card>
        {people.map((person, index) => {
          const row = toRow(person);
          return (
            <PersonRow
              key={row.id}
              person={row}
              isFirst={index === 0}
              spokenExtra={spokenExtra?.(row)}
              hint="Chooses this person."
              right={renderRight?.(row)}
              onPress={onChoose ? () => onChoose(row) : undefined}
            />
          );
        })}
      </Card>
    );
  }

  return (
    <View className="gap-5">
      {friends === null ? <RowSkeleton label="Loading your friends" /> : null}
      {friends === "error" ? (
        <Text className="px-1 font-body text-sm text-muted">
          {"Couldn\u2019t load your friends. You can still search everyone."}
        </Text>
      ) : null}
      {shownFriends.length > 0 ? (
        <View>
          <SectionHeading icon="people" title="Friends" />
          {rowsOf(shownFriends)}
        </View>
      ) : null}
      {everyone.length > 0 ? (
        <View>
          <SectionHeading icon="globe" title="Everyone" />
          {rowsOf(everyone)}
        </View>
      ) : null}
      {term === "" && Array.isArray(friends) && friendList.length === 0 ? (
        <StateBlock icon="person-add" title="No friends yet" line={emptyLine} />
      ) : null}
      {term !== "" && !searchable ? (
        <Text className="px-1 text-center font-body text-base text-muted">
          Type 2 or more letters to search everyone.
        </Text>
      ) : null}
      {searchable && settled === null ? <RowSkeleton label="Searching" rows={2} /> : null}
      {settled !== null && settled.people === null ? (
        <ErrorBlock title={"Couldn\u2019t search"} onRetry={retrySearch} />
      ) : null}
      {settled !== null &&
      settled.people !== null &&
      shownFriends.length === 0 &&
      everyone.length === 0 ? (
        <StateBlock icon="search" title="No one found" line="Try a shorter name." />
      ) : null}
    </View>
  );
}
