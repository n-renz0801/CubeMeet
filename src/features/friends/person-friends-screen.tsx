import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { CountPill } from "@/components/ui/count-pill";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";

import { fetchFriendsOf, type PersonFriendsResult } from "./friends-list-api";
import { groupByLetter } from "./group-by-letter";
import { FriendRow } from "./people-rows";

type LoadState = { kind: "loading" } | PersonFriendsResult;

function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName;
}

// The See all friends screen (designed in chat and approved by the owner on 9 Dec 2026, slice 4d
// part 2): every friend of one other person, by letter, in the same rows as All friends on the
// Friends screen. A row that is you shows a "You" chip and opens the Profile tab.
export function PersonFriendsScreen({ userId }: { userId: string }) {
  const { session, isLoading } = useSession();
  const myId = session?.user.id ?? null;
  const isSelf = myId !== null && myId === userId;

  const [state, setState] = useState<LoadState>({ kind: "loading" });
  // The last read failed. What is on screen stays, marked as out of date.
  const [failed, setFailed] = useState(false);
  // Only the newest read may change the screen.
  const latest = useRef(0);

  // Your own friends live on the Friends screen.
  useEffect(() => {
    if (isSelf) router.replace("/friends");
  }, [isSelf]);

  // Loads when the screen opens, on pull to refresh and after a tap on Try again. A reload that
  // fails keeps what is already on screen.
  const load = useCallback(() => {
    if (!myId || isSelf) return Promise.resolve();
    const call = ++latest.current;
    return fetchFriendsOf(userId).then((result) => {
      if (call !== latest.current) return;
      setFailed(result.kind === "error");
      setState((current) => (result.kind === "error" && current.kind === "ok" ? current : result));
    });
  }, [myId, userId, isSelf]);

  useEffect(() => {
    void load();
  }, [load]);
  const pull = usePullRefresh(load);

  function retry() {
    setState({ kind: "loading" });
    void load();
  }

  function openProfile(personId: string) {
    if (personId === myId) router.navigate("/profile");
    else router.push({ pathname: "/users/[id]", params: { id: personId } });
  }

  if (isSelf) return null;

  const ok = state.kind === "ok" ? state : null;
  const name = ok ? firstName(ok.displayName) : "";
  const title = ok ? name + "\u2019s friends" : "Friends";

  const pill = ok ? (
    <CountPill
      count={ok.people.length}
      label={ok.people.length + (ok.people.length === 1 ? " friend" : " friends")}
    />
  ) : null;

  let body: ReactNode;
  if (!myId && !isLoading) {
    body = (
      <LogInPrompt
        icon="people"
        title="Log in to see friends"
        line="Log in to see who this person cubes with."
      />
    );
  } else if (state.kind === "loading") {
    body = <RowSkeleton label="Loading friends" rows={4} />;
  } else if (state.kind === "not_found") {
    body = <StateBlock icon="person" title={"This person isn\u2019t available"} />;
  } else if (state.kind === "error") {
    body = <ErrorBlock onRetry={retry} />;
  } else if (state.people.length === 0) {
    body = (
      <StateBlock
        icon="people"
        title="No friends yet"
        line={firstName(state.displayName) + " hasn\u2019t added anyone."}
      />
    );
  } else {
    body = (
      <View>
        {groupByLetter(state.people).map((group, groupIndex) => (
          <View key={group.letter}>
            <Text
              accessibilityRole="header"
              className={
                (groupIndex === 0 ? "mt-0" : "mt-3") +
                " mb-1 px-2 font-body-medium text-sm text-muted"
              }
            >
              {group.letter}
            </Text>
            <Card>
              {group.people.map((person, index) => (
                <FriendRow
                  key={person.id}
                  person={person}
                  isFirst={index === 0}
                  isYou={person.id === myId}
                  onOpen={() => openProfile(person.id)}
                />
              ))}
            </Card>
          </View>
        ))}
      </View>
    );
  }

  return (
    <Screen
      title={title}
      onBack={() => goBackOr({ pathname: "/users/[id]", params: { id: userId } })}
      headerRight={pill}
      outOfDate={failed && ok !== null}
      {...pull}
    >
      {body}
    </Screen>
  );
}
