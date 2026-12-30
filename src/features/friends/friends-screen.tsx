import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

import { FindPeopleSheet } from "./find-people-sheet";
import { fetchFriendsOverview, type FriendsOverview, type Person } from "./friends-list-api";
import { groupByLetter } from "./group-by-letter";
import { openPerson, PersonLine, RequestLine } from "./person-line";
import { useFriendAction } from "./use-friend-action";

type Row = { letter: string; first: boolean } | { person: Person; last: boolean };

function rowsOf(friends: Person[]): Row[] {
  return groupByLetter(friends).flatMap(({ letter, people }, group): Row[] => [
    { letter, first: group === 0 },
    ...people.map((person, index) => ({ person, last: index === people.length - 1 })),
  ]);
}

async function fetchFriends(userId: string): Promise<PageLoad<FriendsOverview>> {
  const overview = await fetchFriendsOverview(userId);
  return overview ? { kind: "ready", ...overview } : { kind: "error" };
}

const back = () => goBackOr("/profile");

// Without an account.
export function FriendsVisitor({ loading }: { loading: boolean }) {
  return (
    <Page toolbar={<Toolbar title="Friends" onBack={back} />}>
      {loading ? (
        <LoadingRows label="Loading your friends" />
      ) : (
        <StateBlock
          art="first"
          title="Log in to see your friends"
          line="Find the people you cube with."
          action={{ label: "Log in", onPress: () => router.push("/login") }}
        />
      )}
    </Page>
  );
}

// Your friends by letter, with everyone who waits for an answer on top. `find` opens the search with the
// page.
export function FriendsScreen({ userId, find }: { userId: string; find: boolean }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchFriends(userId), [userId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  const actions = useFriendAction(refresh);
  const [finding, setFinding] = useState(find);

  // A new request, or an answer to one of yours.
  const { changeTick } = useUnreadNotifications();
  const seen = useRef(changeTick);
  useEffect(() => {
    if (seen.current === changeTick) return;
    seen.current = changeTick;
    void refresh();
  }, [changeTick, refresh]);

  const open = (id: string) => openPerson(id, userId);

  if (state.kind !== "ready") {
    return (
      <Page toolbar={<Toolbar title="Friends" onBack={back} />}>
        {state.kind === "loading" ? (
          <LoadingRows label="Loading your friends" />
        ) : (
          <ErrorBlock title={"Couldn\u2019t load your friends"} onRetry={retry} />
        )}
      </Page>
    );
  }

  const { received, sent, friends } = state;
  const requests = [...received, ...sent];
  const nobody = requests.length === 0 && friends.length === 0;

  return (
    <Page
      arrives="afterLoading"
      toolbar={
        <Toolbar
          title="Friends"
          onBack={back}
          right={
            // The empty page has its own button.
            nobody ? undefined : (
              <RoundButton icon="addperson" label="Find people" onPress={() => setFinding(true)} />
            )
          }
        />
      }
      outOfDate={outOfDate}
      {...pull}
      list={
        friends.length === 0
          ? undefined
          : {
              items: rowsOf(friends),
              keyOf: (row) => ("letter" in row ? "letter" + row.letter : row.person.id),
              row: (row) =>
                "letter" in row ? (
                  <Text
                    accessibilityRole="header"
                    className={
                      "type-heading-group px-5 text-muted " + (row.first ? "pt-0.5" : "pt-3")
                    }
                  >
                    {row.letter}
                  </Text>
                ) : (
                  <View className="px-5">
                    <PersonLine
                      person={row.person}
                      last={row.last}
                      onOpen={() => open(row.person.id)}
                    />
                  </View>
                ),
            }
      }
    >
      {actions.problem !== null && !finding ? (
        <View className="pb-5">
          <Note kind="problem" text={actions.problem} />
        </View>
      ) : null}
      {requests.length > 0 ? (
        <View className="pb-[26px]">
          <SectionHeading title="Requests" />
          {requests.map((person, index) => (
            <RequestLine
              key={person.id}
              person={person}
              asked={index >= received.length}
              actions={actions}
              last={index === requests.length - 1}
              onOpen={() => open(person.id)}
            />
          ))}
        </View>
      ) : null}
      {friends.length > 0 ? <SectionHeading title="All friends" /> : null}
      {nobody ? (
        <StateBlock
          art="first"
          title="No friends yet"
          line="Find the people you cube with."
          action={{ label: "Find people", onPress: () => setFinding(true) }}
        />
      ) : null}
      <Presence>
        {finding ? (
          <FindPeopleSheet
            overview={state}
            actions={actions}
            onOpen={open}
            onClose={() => setFinding(false)}
          />
        ) : null}
      </Presence>
    </Page>
  );
}
