import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { addRoundEntry, fetchAddable, type Addable } from "./round-entries-api";
import { BottomSheet } from "./rounds-parts";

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
    <BottomSheet
      visible
      title="Add people"
      closeLabel="Close add people"
      onClose={onClose}
      footer={<Button label="Done" onPress={onClose} />}
    >
      {people === null && message === "" ? (
        <Text accessibilityLiveRegion="polite" className="py-4 text-center font-body text-gray-600">
          {"Loading people\u2026"}
        </Text>
      ) : null}
      {people !== null && people.length === 0 ? (
        <Text className="py-4 text-center font-body text-base text-gray-600">
          Everyone registered for this event is already in the round.
        </Text>
      ) : null}
      {people !== null && people.length > 0 ? (
        <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
          {people.map((person, index) => (
            <View
              key={person.id}
              className={
                "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
                (index === 0 ? "" : " border-t border-ink/[0.08]")
              }
            >
              <Avatar name={person.name} path={person.avatarPath} size={40} />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-body-medium text-base text-ink">
                  {person.name}
                </Text>
                {person.username === "" ? null : (
                  <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                    {"@" + person.username}
                  </Text>
                )}
              </View>
              <View className="w-24">
                <Button
                  label="Add"
                  variant="tonal"
                  loading={busyId === person.id}
                  disabled={busyId !== null}
                  onPress={() => add(person)}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {message !== "" ? (
        <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-sm text-error">
          {message}
        </Text>
      ) : null}
    </BottomSheet>
  );
}
