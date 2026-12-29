import { useEffect, useState } from "react";
import { View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { colors } from "@/theme/colors";

import { addRoundEntry, fetchAddable, type Addable } from "./round-entries-api";

// Organizers add people who registered for the event of the round and are not in it. Someone who was
// added stays in the list with a check, so the rows do not move under the finger.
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
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    // A second try starts by clearing `failed`.
    if (failed) return;
    let active = true;
    void fetchAddable(cubemeetId, eventCode, roundId).then((list) => {
      if (!active) return;
      if (list === null) setFailed(true);
      else setPeople(list);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, eventCode, roundId, failed]);

  function add(person: Addable) {
    if (busyId !== null) return;
    setBusyId(person.id);
    setMessage("");
    void addRoundEntry(roundId, person.id).then((result) => {
      setBusyId(null);
      if (result.ok) {
        setAdded((old) => new Set(old).add(person.id));
        onChanged();
        return;
      }
      setMessage(result.message);
      if (result.stale) onChanged();
    });
  }

  return (
    <Sheet visible title="Add people" onClose={onClose}>
      {message !== "" ? (
        <View className="pb-3">
          <Note kind="problem" text={message} />
        </View>
      ) : null}
      {people === null ? (
        failed ? (
          <ErrorBlock title={"Couldn\u2019t load the people"} onRetry={() => setFailed(false)} />
        ) : (
          <LoadingRows label="Loading people" />
        )
      ) : people.length === 0 ? (
        <StateBlock title="Everyone is in" line="Nobody else registered for this event." />
      ) : (
        people.map((person, index) => (
          <ListRow
            key={person.id}
            title={person.name}
            detail={person.username === "" ? undefined : "@" + person.username}
            picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
            last={index === people.length - 1}
            right={
              added.has(person.id) ? (
                <View
                  accessible
                  accessibilityLabel="Added"
                  className="h-11 w-11 items-center justify-center rounded-full bg-primary"
                >
                  <Icon name="check" size={21} color={colors.onPrimary} />
                </View>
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
        ))
      )}
    </Sheet>
  );
}
