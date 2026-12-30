import { useEffect, useState } from "react";
import { View } from "react-native";

import { Note } from "@/components/ui/note";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { RoundButton, RoundMark } from "@/components/ui/round-button";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";

import { appointOrganizer, type OrganizerPerson } from "./organizers-api";

// Adding organizers. Nobody has to accept (PRD 5.3), so the plus is one tap; the sheet stays open to
// add more. The parent mounts it each time it opens.
export function AddOrganizerSheet({
  cubemeetId,
  myId,
  organizerIds,
  onClose,
  onAdd,
}: {
  cubemeetId: string;
  myId: string;
  organizerIds: string[];
  onClose: () => void;
  onAdd: (person: OrganizerPerson) => void;
}) {
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState<Person[] | null | "error">(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchFriendsOverview(myId)
      .catch(() => null)
      .then((overview) => {
        if (active) setFriends(overview ? overview.friends : "error");
      });
    return () => {
      active = false;
    };
  }, [myId]);

  function add(person: RowPerson) {
    if (busyId !== null) return;
    setProblem(null);
    setBusyId(person.id);
    void appointOrganizer(cubemeetId, person.id).then((result) => {
      setBusyId(null);
      if (result.ok) {
        feel.done();
        onAdd(person);
      } else setProblem(result.message);
    });
  }

  return (
    <Sheet
      visible
      title="Add organizers"
      onClose={onClose}
      header={<SearchField value={query} onChangeText={setQuery} placeholder="Name or username" />}
    >
      {problem !== null ? (
        <View className="pb-2">
          <Note kind="problem" text={problem} />
        </View>
      ) : null}
      <PeoplePicker
        query={query}
        friends={friends}
        excludeId={myId}
        emptyLine="Search by name to add anyone."
        renderRight={(person) =>
          organizerIds.includes(person.id) ? (
            <RoundMark label="Organizer" />
          ) : (
            <RoundButton
              icon="plus"
              size={44}
              label={"Add " + person.name}
              loading={busyId === person.id}
              onPress={() => add(person)}
            />
          )
        }
      />
    </Sheet>
  );
}
