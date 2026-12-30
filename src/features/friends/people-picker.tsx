import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import type { RowPerson } from "@/components/ui/person-row";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NoMatches, StateBlock } from "@/components/ui/state-block";

import type { Person } from "./friends-list-api";
import { usePeopleSearch } from "./use-people-search";

function toRowPerson(person: Person): RowPerson {
  return {
    id: person.id,
    name: person.displayName,
    username: person.username ?? "",
    avatarPath: person.avatarPath,
  };
}

// Choosing a person, the same everywhere (add an organizer, hand over a Cubemeet or a community,
// invite to a community). The caller draws the search field, because it sits in a sheet or on a
// page, and passes its text here. The people of `first` and your friends are always listed, filtered
// by the text; everyone else is searched from two letters on.
export function PeoplePicker({
  query,
  friends,
  first = [],
  excludeId,
  emptyLine,
  renderRight,
  onChoose,
  detailOf,
  tagOf,
}: {
  query: string;
  // Null while they load, "error" when they could not (everyone can still be searched).
  friends: Person[] | null | "error";
  // Likely choices, above the friends.
  first?: RowPerson[];
  // The signed-in person, who can't pick themselves.
  excludeId?: string;
  // What to do when there is nobody to list yet, for example "Search by name to invite anyone."
  emptyLine: string;
  // The action at the right of a person.
  renderRight?: (person: RowPerson) => ReactNode;
  // Makes the whole row the choice.
  onChoose?: (person: RowPerson) => void;
  // Under the name instead of the username, for example "Organizer".
  detailOf?: (person: RowPerson) => string | undefined;
  // How this person already stands, at the right.
  tagOf?: (person: RowPerson) => string | undefined;
}) {
  const { search, retry } = usePeopleSearch(query);
  const term = query.trim().toLowerCase().replace(/^@/, "");

  const known = new Map<string, RowPerson>();
  for (const person of [...first, ...(Array.isArray(friends) ? friends.map(toRowPerson) : [])]) {
    if (person.id !== excludeId && !known.has(person.id)) known.set(person.id, person);
  }
  const listed = [...known.values()].filter(
    (person) => person.name.toLowerCase().includes(term) || person.username.includes(term),
  );
  const everyone = (search.kind === "found" ? search.people : [])
    .filter((person) => person.id !== excludeId && !known.has(person.id))
    .map(toRowPerson);
  const rows = [...listed, ...everyone];

  return (
    <View>
      {friends === null ? <LoadingRows label="Loading your friends" /> : null}
      {friends === "error" ? (
        <Text className="type-body-small py-2 text-muted">
          {"Couldn\u2019t load your friends. You can still search everyone."}
        </Text>
      ) : null}
      {rows.map((person, index) => (
        <ListRow
          key={person.id}
          title={person.name}
          detail={detailOf?.(person) ?? (person.username ? "@" + person.username : undefined)}
          value={tagOf?.(person)}
          picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
          right={renderRight?.(person)}
          onPress={onChoose ? () => onChoose(person) : undefined}
          last={index === rows.length - 1}
        />
      ))}
      {term === "" && Array.isArray(friends) && known.size === 0 ? (
        <StateBlock art="first" title="No friends yet" line={emptyLine} />
      ) : null}
      {search.kind === "short" ? (
        <Text className="type-body-small py-3 text-center text-muted">
          Type 2 or more letters to search everyone.
        </Text>
      ) : null}
      {search.kind === "searching" ? <LoadingRows label="Searching" rows={2} /> : null}
      {search.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t search"} onRetry={retry} />
      ) : null}
      {search.kind === "found" && rows.length === 0 ? <NoMatches /> : null}
    </View>
  );
}
