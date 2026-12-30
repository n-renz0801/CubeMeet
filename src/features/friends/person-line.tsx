import { router } from "expo-router";
import type { ReactElement } from "react";
import { View } from "react-native";

import { AnswerButtons } from "@/components/ui/answer-buttons";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { RoundButton } from "@/components/ui/round-button";

import type { Person } from "./friends-list-api";
import type { Relationship } from "./people-api";
import type { FriendActions } from "./use-friend-action";

export function openPerson(id: string, myId: string | null) {
  if (id === myId) router.navigate("/profile");
  else router.push({ pathname: "/users/[id]", params: { id } });
}

// A person in a list of friends. A tap opens the profile.
export function PersonLine({
  person,
  detail = person.username ? "@" + person.username : undefined,
  value,
  right,
  last,
  onOpen,
}: {
  person: Person;
  detail?: string;
  value?: string;
  right?: ReactElement;
  last: boolean;
  onOpen: () => void;
}) {
  return (
    <ListRow
      title={person.displayName}
      detail={detail}
      picture={<Avatar name={person.displayName} path={person.avatarPath} size={44} />}
      value={value}
      right={right}
      arrow={value === undefined}
      last={last}
      onPress={onOpen}
    />
  );
}

// Someone who asked you: no or yes. Someone you asked: take it back.
export function RequestLine({
  person,
  asked,
  actions,
  last,
  onOpen,
}: {
  person: Person;
  // You asked them.
  asked: boolean;
  actions: FriendActions;
  last: boolean;
  onOpen: () => void;
}) {
  const { busy, run } = actions;
  const mine = busy?.id === person.id ? busy.action : null;
  return (
    <PersonLine
      person={person}
      detail={asked ? "You asked" : undefined}
      last={last}
      onOpen={onOpen}
      right={
        asked ? (
          <RoundButton
            icon="close"
            size={44}
            label={"Take back your request to " + person.displayName}
            loading={mine === "cancel"}
            onPress={() => void run("cancel", person.id)}
          />
        ) : (
          <AnswerButtons
            acceptLabel={"Accept " + person.displayName}
            declineLabel={"Decline " + person.displayName}
            busy={mine === "accept" || mine === "decline" ? mine : null}
            locked={busy !== null}
            onAccept={() => void run("accept", person.id)}
            onDecline={() => void run("decline", person.id)}
          />
        )
      }
    />
  );
}

// Anyone, and how you stand with them: a plus to ask, a check when they asked you, else a word.
export function StandingLine({
  person,
  relation,
  actions,
  last,
  onOpen,
}: {
  person: Person;
  relation: Relationship | "you";
  actions: FriendActions;
  last: boolean;
  onOpen: () => void;
}) {
  if (relation !== "none" && relation !== "request_received") {
    const word = relation === "you" ? "You" : relation === "friends" ? "Friends" : "Asked";
    return <PersonLine person={person} value={word} last={last} onOpen={onOpen} />;
  }
  const asked = relation === "request_received";
  const { busy, run } = actions;
  return (
    <PersonLine
      person={person}
      detail={asked ? "Asked you" : undefined}
      last={last}
      onOpen={onOpen}
      right={
        <View>
          <RoundButton
            icon={asked ? "check" : "plus"}
            kind={asked ? "main" : "soft"}
            size={44}
            label={(asked ? "Accept " : "Add ") + person.displayName}
            loading={busy?.id === person.id}
            onPress={() => void run(asked ? "accept" : "send", person.id)}
          />
        </View>
      }
    />
  );
}
