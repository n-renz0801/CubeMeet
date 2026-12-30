import { router } from "expo-router";
import { useCallback, useEffect } from "react";
import { View } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { firstNames } from "@/features/cubemeets/live/names";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";

import {
  fetchFriendsOf,
  fetchFriendsOverview,
  relationTo,
  type FriendsOverview,
  type Person,
} from "./friends-list-api";
import { openPerson, StandingLine } from "./person-line";
import { useFriendAction } from "./use-friend-action";

type Theirs = { displayName: string; people: Person[]; mine: FriendsOverview };

async function fetchTheirs(personId: string, myId: string): Promise<PageLoad<Theirs>> {
  const [theirs, mine] = await Promise.all([fetchFriendsOf(personId), fetchFriendsOverview(myId)]);
  if (theirs.kind === "not_found") return { kind: "notFound" };
  if (theirs.kind === "error" || !mine) return { kind: "error" };
  return { kind: "ready", displayName: theirs.displayName, people: theirs.people, mine };
}

// The friends of someone else, and how you stand with each of them.
export function PersonFriendsScreen({ personId, myId }: { personId: string; myId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchTheirs(personId, myId), [personId, myId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  const actions = useFriendAction(refresh);

  // Yours have a page of their own.
  const isSelf = personId === myId;
  useEffect(() => {
    if (isSelf) router.replace("/friends");
  }, [isSelf]);
  if (isSelf) return null;

  const ready = state.kind === "ready" ? state : null;
  const first = ready ? firstNames([ready.displayName], [ready.displayName])[0] : "";

  return (
    <Page
      toolbar={
        <Toolbar
          title={ready ? first + "\u2019s friends" : "Friends"}
          onBack={() => goBackOr({ pathname: "/users/[id]", params: { id: personId } })}
        />
      }
      outOfDate={outOfDate}
      {...pull}
      list={
        ready && ready.people.length > 0
          ? {
              items: ready.people,
              keyOf: (person) => person.id,
              row: (person, index) => (
                <View className="px-5">
                  <StandingLine
                    person={person}
                    relation={person.id === myId ? "you" : relationTo(ready.mine, person.id)}
                    actions={actions}
                    last={index === ready.people.length - 1}
                    onOpen={() => openPerson(person.id, myId)}
                  />
                </View>
              ),
            }
          : undefined
      }
    >
      {actions.problem !== null ? (
        <View className="pb-3">
          <Note kind="problem" text={actions.problem} />
        </View>
      ) : null}
      {state.kind === "loading" ? <LoadingRows label="Loading friends" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the friends"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? (
        <NotAvailable onBack={() => router.dismissTo("/")} backLabel="Back to Home" />
      ) : null}
      {ready && ready.people.length === 0 ? (
        <StateBlock art="first" title="No friends yet" />
      ) : null}
    </Page>
  );
}
