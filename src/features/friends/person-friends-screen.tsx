import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { CountPill } from "@/components/ui/count-pill";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useSession } from "@/features/auth/auth-provider";

import { fetchFriendsOf, type PersonFriendsResult } from "./friends-list-api";
import { groupByLetter } from "./group-by-letter";
import { FriendRow } from "./people-rows";

// Same value as the `primary` token (the spinner needs a plain color string).
const PRIMARY = "#2457F5";

type LoadState = { kind: "loading" } | PersonFriendsResult;

function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName;
}

// The See all friends screen (designed in chat and approved by the owner on 9 Dec 2026, slice 4d
// part 2): every friend of one other person, by letter, in the same rows as All friends on the
// Friends screen. A row that is you shows a "You" chip and opens the Profile tab.
export function PersonFriendsScreen({ userId }: { userId: string }) {
  const { session } = useSession();
  const myId = session?.user.id ?? null;
  const isSelf = myId !== null && myId === userId;

  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [reloadTick, setReloadTick] = useState(0);

  // Your own friends live on the Friends screen.
  useEffect(() => {
    if (isSelf) router.replace("/friends");
  }, [isSelf]);

  // Loads when the screen opens and after a tap on Try again. A reload that fails keeps what is
  // already on screen.
  useEffect(() => {
    if (!myId || isSelf) return;
    let cancelled = false;
    fetchFriendsOf(userId).then((result) => {
      if (cancelled) return;
      setState((current) => (result.kind === "error" && current.kind === "ok" ? current : result));
    });
    return () => {
      cancelled = true;
    };
  }, [myId, userId, isSelf, reloadTick]);

  function retry() {
    setState({ kind: "loading" });
    setReloadTick((tick) => tick + 1);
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
  if (!myId) {
    body = <StateBlock line="Log in to see friends." />;
  } else if (state.kind === "loading") {
    body = (
      <StateBlock>
        <ActivityIndicator accessibilityLabel="Loading friends" color={PRIMARY} />
      </StateBlock>
    );
  } else if (state.kind === "not_found") {
    body = <StateBlock line={"This person isn\u2019t available."} />;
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
                " mb-1 px-2 font-body-medium text-sm text-gray-600"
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
    >
      {body}
    </Screen>
  );
}
