import { useEffect, useState } from "react";
import { View } from "react-native";

import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { RoundButton } from "@/components/ui/round-button";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";
import { shareOfCommunity } from "@/features/sharing/links";
import { ShareSheet } from "@/features/sharing/share-sheet";

import { inviteToCommunity } from "./community-invitations-api";
import { respondToJoinRequest } from "./community-membership-api";
import type { CommunityPeople } from "./community-people-api";

// Inviting people to a community, for its owner. The sheet stays open to invite more. Someone who
// already asked to join gets the check that lets them in. The parent mounts it each time it opens.
export function InvitePeopleSheet({
  communityId,
  myId,
  people,
  onClose,
  onChanged,
}: {
  communityId: string;
  myId: string;
  people: CommunityPeople;
  onClose: () => void;
  // Reads the people again; the row waits for it.
  onChanged: () => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState<Person[] | null | "error">(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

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

  const isIn = (list: RowPerson[], person: RowPerson) => list.some(({ id }) => id === person.id);

  // Read again after a failure too: the usual reason is that the list was out of date.
  async function add(person: RowPerson, asked: boolean) {
    if (busyId !== null) return;
    setProblem(null);
    setBusyId(person.id);
    const result = asked
      ? await respondToJoinRequest(communityId, person.id, true)
      : await inviteToCommunity(communityId, person.id);
    if (result.ok) {
      feel.done();
      await onChanged();
    } else {
      setProblem(result.message);
      void onChanged();
    }
    setBusyId(null);
  }

  function tagOf(person: RowPerson): string | undefined {
    if (isIn(people.members, person)) return "Member";
    return isIn(people.invited, person) && !isIn(people.requests, person) ? "Invited" : undefined;
  }

  return (
    <Sheet
      visible
      title="Invite people"
      onClose={onClose}
      action={{ icon: "share", label: "Share", onPress: () => setSharing(true) }}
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
        emptyLine="Search by name to invite anyone."
        tagOf={tagOf}
        renderRight={(person) => {
          if (tagOf(person)) return null;
          const asked = isIn(people.requests, person);
          return (
            <RoundButton
              icon={asked ? "check" : "plus"}
              kind={asked ? "main" : "soft"}
              size={44}
              label={asked ? "Let " + person.name + " in" : "Invite " + person.name}
              loading={busyId === person.id}
              onPress={() => void add(person, asked)}
            />
          );
        }}
      />
      <Presence>
        {sharing ? (
          <ShareSheet
            target={shareOfCommunity({ ...people, id: communityId })}
            onClose={() => setSharing(false)}
          />
        ) : null}
      </Presence>
    </Sheet>
  );
}
