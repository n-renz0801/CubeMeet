import { useEffect, useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { PersonRow } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { StateBlock } from "@/components/ui/state-block";

import { addRoundEntry, fetchAddable, type Addable } from "./round-entries-api";

// Organizers add people who registered for the round's event (Phase 8 slice 8c). A person leaves
// the list once added, and the Round screen reads again.
export function AddPeopleSheet({
  cubemeetId,
  roundId,
  eventCode,
  onClose,
  onChanged,
}: {
  cubemeetId: string;
  roundId: string;
  eventCode: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [people, setPeople] = useState<Addable[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetchAddable(cubemeetId, eventCode, roundId).then((list) => {
      if (!active) return;
      if (list === null) {
        setMessage("Couldn\u2019t load the people. Close this and try again.");
        return;
      }
      setPeople(list);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, eventCode, roundId]);

  function add(person: Addable) {
    if (busyId !== null) return;
    setBusyId(person.id);
    setMessage("");
    void addRoundEntry(roundId, person.id).then((result) => {
      setBusyId(null);
      if (result.ok) {
        setPeople((list) => (list ?? []).filter((item) => item.id !== person.id));
        onChanged();
        return;
      }
      setMessage(result.message);
      if (result.stale) onChanged();
    });
  }

  return (
    <Sheet visible title="Add people" onClose={onClose}>
      <View className="gap-3">
        {message !== "" ? <FormError message={message} /> : null}
        {people === null && message === "" ? <RowSkeleton label="Loading people" /> : null}
        {people !== null && people.length === 0 ? (
          <StateBlock line="Everyone registered for this event is already in the round." />
        ) : null}
        {people !== null && people.length > 0 ? (
          <Card>
            {people.map((person, index) => (
              <PersonRow
                key={person.id}
                person={person}
                isFirst={index === 0}
                right={
                  <Button
                    label="Add"
                    variant="tonal"
                    accessibilityLabel={"Add " + person.name + " to this round"}
                    loading={busyId === person.id}
                    disabled={busyId !== null && busyId !== person.id}
                    onPress={() => add(person)}
                  />
                }
              />
            ))}
          </Card>
        ) : null}
      </View>
    </Sheet>
  );
}
