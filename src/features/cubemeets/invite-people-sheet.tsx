import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock } from "@/components/ui/state-block";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";
import type { ShareTarget } from "@/features/sharing/links";
import { ShareSheet } from "@/features/sharing/share-sheet";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";

import { fetchInvitePeople, inviteToCubemeet, type InvitePeople } from "./cubemeet-invitations-api";

// Organizers invite people to the Cubemeet, or to one event of it: then those who are in the Cubemeet and
// not in the event come first. The sheet stays open to invite more. The parent mounts it each time it opens.
export function InvitePeopleSheet({
  cubemeetId,
  myId,
  event = null,
  share,
  onClose,
  onChanged,
}: {
  cubemeetId: string;
  myId: string;
  event?: { code: string; name: string } | null;
  // For someone without an account.
  share: ShareTarget | null;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState<Person[] | null | "error">(null);
  const [people, setPeople] = useState<InvitePeople | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const load = useCallback(
    () =>
      fetchInvitePeople(cubemeetId).then((next) => {
        if (next) setPeople(next);
        setFailed(next === null);
      }),
    [cubemeetId],
  );
  useEffect(() => {
    void load();
  }, [load]);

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

  const code = event?.code ?? null;
  const going = new Map((people?.going ?? []).map((person) => [person.id, person]));
  const invited = new Set(
    (people?.invited ?? []).filter((item) => item.eventCode === code).map((item) => item.id),
  );
  const inEvent = (id: string) => going.get(id)?.events.some((item) => item.code === code) === true;
  const fullAt = people?.fullAt ?? null;

  function tagOf(person: RowPerson): string | undefined {
    if (code === null ? going.has(person.id) : inEvent(person.id)) return "Going";
    return invited.has(person.id) ? "Invited" : undefined;
  }

  // Read again after a failure too: the usual reason is that the list was out of date.
  async function invite(person: RowPerson) {
    if (busyId !== null) return;
    setProblem(null);
    setBusyId(person.id);
    const result = await inviteToCubemeet(cubemeetId, person.id, code);
    if (result.ok) feel.done();
    else setProblem(result.message);
    if (result.ok || result.stale) {
      await load();
      onChanged?.();
    }
    setBusyId(null);
  }

  return (
    <Sheet
      visible
      title={event ? "Invite to " + event.name : "Invite people"}
      onClose={onClose}
      action={
        share ? { icon: "share", label: "Share", onPress: () => setSharing(true) } : undefined
      }
      header={
        <View className="gap-2">
          {fullAt !== null ? (
            <Note
              icon="people"
              text={
                (fullAt === 1 ? "The only place is" : "All " + fullAt + " places are") +
                " taken. Raise the limit to invite " +
                (event ? "someone new." : "more people.")
              }
            />
          ) : null}
          <SearchField value={query} onChangeText={setQuery} placeholder="Name or username" />
        </View>
      }
    >
      {problem !== null ? (
        <View className="pb-2">
          <Note kind="problem" text={problem} />
        </View>
      ) : null}
      {people === null ? (
        failed ? (
          <ErrorBlock
            title={"Couldn\u2019t load the people"}
            onRetry={() => {
              setFailed(false);
              void load();
            }}
          />
        ) : (
          <LoadingRows label="Loading people" />
        )
      ) : (
        <PeoplePicker
          query={query}
          friends={friends}
          first={event ? people.going.filter((person) => !inEvent(person.id)) : undefined}
          excludeId={myId}
          emptyLine="Search by name to invite anyone."
          detailOf={(person) =>
            event && going.has(person.id) && !inEvent(person.id) ? "In this Cubemeet" : undefined
          }
          tagOf={tagOf}
          renderRight={(person) =>
            tagOf(person) || (fullAt !== null && !going.has(person.id)) ? null : (
              <RoundButton
                icon="plus"
                size={44}
                label={"Invite " + person.name}
                loading={busyId === person.id}
                onPress={() => void invite(person)}
              />
            )
          }
        />
      )}
      <Presence>
        {sharing && share ? <ShareSheet target={share} onClose={() => setSharing(false)} /> : null}
      </Presence>
    </Sheet>
  );
}
