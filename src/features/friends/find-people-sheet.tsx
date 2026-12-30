import { useState } from "react";
import { Text, View } from "react-native";

import { Note } from "@/components/ui/note";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, NoMatches } from "@/components/ui/state-block";

import { relationTo, type FriendsOverview } from "./friends-list-api";
import { StandingLine } from "./person-line";
import type { FriendActions } from "./use-friend-action";
import { usePeopleSearch } from "./use-people-search";

// Finding anyone by name or username. It stays open to ask more people.
export function FindPeopleSheet({
  overview,
  actions,
  onOpen,
  onClose,
}: {
  overview: FriendsOverview;
  actions: FriendActions;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const { search, retry } = usePeopleSearch(query);
  const people = search.kind === "found" ? search.people : [];

  return (
    <Sheet
      visible
      title="Find people"
      onClose={onClose}
      header={
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Name or username"
          autoFocus
        />
      }
    >
      {/* The sheet keeps its height while the results come and go. */}
      <View className="min-h-[280px]">
        {actions.problem !== null ? <Note kind="problem" text={actions.problem} /> : null}
        {people.map((person, index) => (
          <StandingLine
            key={person.id}
            person={person}
            relation={relationTo(overview, person.id)}
            actions={actions}
            last={index === people.length - 1}
            onOpen={() => {
              onClose();
              onOpen(person.id);
            }}
          />
        ))}
        {search.kind === "short" ? (
          <Text className="type-body-small py-3 text-center text-muted">
            Type 2 or more letters.
          </Text>
        ) : null}
        {search.kind === "searching" ? <LoadingRows label="Searching" rows={3} /> : null}
        {search.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t search"} onRetry={retry} />
        ) : null}
        {search.kind === "found" && people.length === 0 ? <NoMatches /> : null}
      </View>
    </Sheet>
  );
}
