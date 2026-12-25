import { useEffect, useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { PersonTag, type RowPerson } from "@/components/ui/person-row";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";

import { appointOrganizer, type OrganizerPerson } from "./organizers-api";

// Adding organizers. Appointment needs no acceptance (PRD 5.3), so Add is one tap; the sheet stays
// open to add more. The parent mounts it each time it opens.
export function AddOrganizerSheet({
  cubemeetId,
  myId,
  creatorId,
  organizerIds,
  onClose,
  onAdd,
}: {
  cubemeetId: string;
  myId: string;
  creatorId: string;
  organizerIds: string[];
  onClose: () => void;
  onAdd: (person: OrganizerPerson) => void;
}) {
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState<Person[] | null | "error">(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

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
    setErrorText(null);
    setBusyId(person.id);
    void appointOrganizer(cubemeetId, person.id).then((result) => {
      setBusyId(null);
      if (result.ok) onAdd(person);
      else setErrorText(result.message);
    });
  }

  function stateOf(person: RowPerson): string | null {
    if (person.id === creatorId) return "Creator";
    return organizerIds.includes(person.id) ? "Organizer" : null;
  }

  return (
    <Sheet
      visible
      title="Add an organizer"
      onClose={onClose}
      header={<SearchField value={query} onChangeText={setQuery} placeholder="Search people" />}
    >
      <View className="gap-4 pb-2">
        {errorText ? <FormError message={errorText} /> : null}
        <PeoplePicker
          query={query}
          friends={friends}
          excludeId={myId}
          emptyLine="Search by name to add anyone."
          spokenExtra={(person) => {
            const state = stateOf(person);
            return state ? ", " + state.toLowerCase() : "";
          }}
          renderRight={(person) => {
            const state = stateOf(person);
            if (state) return <PersonTag label={state} />;
            return (
              <Button
                label="Add"
                variant="tonal"
                accessibilityLabel={"Add " + person.name + " as an organizer"}
                loading={busyId === person.id}
                disabled={busyId !== null && busyId !== person.id}
                onPress={() => add(person)}
              />
            );
          }}
        />
      </View>
    </Sheet>
  );
}
