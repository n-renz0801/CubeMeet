import { useEffect, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { RoundButton, RoundMark } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import type { ShareTarget } from "@/features/sharing/links";
import { ShareSheet } from "@/features/sharing/share-sheet";
import { feel } from "@/lib/feel";

import { addRoundEntry, fetchAddable, type Addable } from "./round-entries-api";

// Organizers add people who registered for the event of the round and are not in it. Someone who was
// added stays in the list with a check, so the rows do not move under the finger.
export function AddPeopleSheet({
  cubemeetId,
  roundId,
  eventCode,
  share,
  onClose,
  onChanged,
}: {
  cubemeetId: string;
  roundId: string;
  eventCode: string;
  // For someone who isn't registered yet.
  share: ShareTarget;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [people, setPeople] = useState<Addable[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sharing, setSharing] = useState(false);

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
        feel.done();
        setAdded((old) => new Set(old).add(person.id));
        onChanged();
        return;
      }
      setMessage(result.message);
      if (result.stale) onChanged();
    });
  }

  return (
    <Sheet
      visible
      title="Add people"
      onClose={onClose}
      action={{ icon: "share", label: "Share", onPress: () => setSharing(true) }}
    >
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
        <Arrive>
          {people.map((person, index) => (
            <ListRow
              key={person.id}
              title={person.name}
              detail={person.username === "" ? undefined : "@" + person.username}
              picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
              last={index === people.length - 1}
              right={
                added.has(person.id) ? (
                  <RoundMark label="Added" />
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
          ))}
        </Arrive>
      )}
      <Presence>
        {sharing ? <ShareSheet target={share} onClose={() => setSharing(false)} /> : null}
      </Presence>
    </Sheet>
  );
}
