import { Text, View } from "react-native";

import { AnswerButtons } from "@/components/ui/answer-buttons";
import { Button } from "@/components/ui/button";
import { PersonRow, type RowPerson } from "@/components/ui/person-row";
import type { ScreenList } from "@/components/ui/screen";

import type { Person, SearchPerson } from "./friends-list-api";
import { groupByLetter } from "./group-by-letter";
import type { FriendAction } from "./people-api";

export function toRowPerson(person: Person): RowPerson {
  return {
    id: person.id,
    name: person.displayName,
    username: person.username ?? "",
    avatarPath: person.avatarPath,
  };
}

type ActionRowProps = {
  person: Person;
  isFirst: boolean;
  // The action running for THIS person, if any.
  busyAction: FriendAction | null;
  // Some action is running (for anyone): every other button is dimmed.
  locked: boolean;
  onOpen: () => void;
};

// A request you received: accept or decline.
export function ReceivedRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onAccept,
  onDecline,
}: ActionRowProps & { onAccept: () => void; onDecline: () => void }) {
  return (
    <PersonRow
      person={toRowPerson(person)}
      isFirst={isFirst}
      spokenExtra=", wants to be your friend"
      onPress={onOpen}
      right={
        <AnswerButtons
          acceptLabel={"Accept request from " + person.displayName}
          declineLabel={"Decline request from " + person.displayName}
          busy={busyAction === "accept" || busyAction === "decline" ? busyAction : null}
          locked={locked}
          onAccept={onAccept}
          onDecline={onDecline}
        />
      }
    />
  );
}

// A request you sent.
export function SentRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onCancel,
}: ActionRowProps & { onCancel: () => void }) {
  return (
    <PersonRow
      person={toRowPerson(person)}
      isFirst={isFirst}
      spokenExtra=", request sent"
      onPress={onOpen}
      right={
        <Button
          label="Cancel"
          variant="tonal"
          accessibilityLabel={"Cancel request to " + person.displayName}
          loading={busyAction === "cancel"}
          disabled={locked && busyAction !== "cancel"}
          onPress={onCancel}
        />
      }
    />
  );
}

// A search result: Add when you are not connected, Accept when they asked you, else a tag that says
// how you stand (a sent request is cancelled from the Sent tab or the profile).
export function SearchRow({
  person,
  isFirst,
  busyAction,
  locked,
  onOpen,
  onAdd,
  onAccept,
}: ActionRowProps & { person: SearchPerson; onAdd: () => void; onAccept: () => void }) {
  const { relationship } = person;
  const row = { person: toRowPerson(person), isFirst, onPress: onOpen };
  if (relationship === "none") {
    return (
      <PersonRow
        {...row}
        right={
          <Button
            label="Add"
            variant="tonal"
            accessibilityLabel={"Add " + person.displayName + " as a friend"}
            loading={busyAction === "send"}
            disabled={locked && busyAction !== "send"}
            onPress={onAdd}
          />
        }
      />
    );
  }
  if (relationship === "request_received") {
    return (
      <PersonRow
        {...row}
        spokenExtra=", wants to be your friend"
        right={
          <Button
            label="Accept"
            accessibilityLabel={"Accept request from " + person.displayName}
            loading={busyAction === "accept"}
            disabled={locked && busyAction !== "accept"}
            onPress={onAccept}
          />
        }
      />
    );
  }
  return <PersonRow {...row} tag={relationship === "request_sent" ? "Sent" : "Friends"} />;
}

type LetterItem = { letter: string } | { person: Person; first: boolean };

// People by the first letter of their name, as the long list of a `Screen`.
export function peopleByLetter(
  people: Person[],
  myId: string | null,
  onOpen: (id: string) => void,
): ScreenList<LetterItem> {
  return {
    items: groupByLetter(people).flatMap((group): LetterItem[] => [
      { letter: group.letter },
      ...group.people.map((person, index) => ({ person, first: index === 0 })),
    ]),
    keyOf: (item) => ("letter" in item ? "letter-" + item.letter : item.person.id),
    row: (item, index) =>
      "letter" in item ? (
        <View className={"px-4 pb-1 pt-3" + (index === 0 ? "" : " border-t border-line")}>
          <Text accessibilityRole="header" className="font-body-semibold text-sm text-muted">
            {item.letter}
          </Text>
        </View>
      ) : (
        <PersonRow
          person={toRowPerson(item.person)}
          isFirst={item.first}
          tag={item.person.id === myId ? "You" : undefined}
          onPress={() => onOpen(item.person.id)}
        />
      ),
  };
}
