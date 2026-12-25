import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { CountPill } from "@/components/ui/count-pill";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";
import { colors } from "@/theme/colors";

import {
  applyFriendAction,
  fetchFriendsOverview,
  searchPeople,
  type FriendsOverview,
  type Person,
  type SearchResult,
} from "./friends-list-api";
import { groupByLetter } from "./group-by-letter";
import { runFriendAction, type FriendAction, type Relationship } from "./people-api";
import { FriendRow, ReceivedRow, SearchRow, SentRow } from "./people-rows";

const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;

// The lists are stored with the user they belong to, so after a sign-out and a sign-in as someone
// else the old lists are never shown.
type Loaded = { userId: string; data: FriendsOverview };
// One finished search, stored with the (trimmed) text it was made for.
type SearchState = { term: string; result: SearchResult };

type Tab = "received" | "sent";

function withRelationship(
  state: SearchState | null,
  personId: string,
  relationship: Relationship,
): SearchState | null {
  if (!state || !state.result.ok) return state;
  return {
    term: state.term,
    result: {
      ok: true,
      people: state.result.people.map((person) =>
        person.id === personId ? { ...person, relationship } : person,
      ),
    },
  };
}

function SegmentButton({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label + ", " + count}
      onPress={onPress}
      className={
        "min-h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-lg" +
        (selected ? " bg-card" : " active:bg-primary/10")
      }
    >
      <Text
        className={
          selected ? "font-body-medium text-base" : "font-body-medium text-base text-muted"
        }
        style={selected ? { color: colors.navy } : undefined}
      >
        {label}
      </Text>
      <View
        className={
          "min-w-[24px] items-center rounded-full px-2 py-0.5 " +
          (selected ? "bg-primary/10" : "bg-bone")
        }
      >
        <Text
          className="font-body-medium text-sm"
          style={{ color: selected ? colors.navy : colors.neutral, fontVariant: ["tabular-nums"] }}
        >
          {count}
        </Text>
      </View>
    </Pressable>
  );
}

function openProfile(personId: string) {
  router.push({ pathname: "/users/[id]", params: { id: personId } });
}

// The Friends screen (approved pictures p4-05 and p4-06, slice 4d). With the search field empty it
// shows your requests (a Received and Sent switch) and your friends by letter. With 2 or more
// letters in the field it shows the search results instead, on the same screen.
export function FriendsScreen() {
  const { session, isLoading } = useSession();
  const userId = session?.user.id ?? null;
  const { changeTick } = useUnreadNotifications();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // null means "not chosen yet": the first tab with something in it is shown.
  const [tab, setTab] = useState<Tab | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: FriendAction } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Loads the requests and the friends. `isActive` lets the caller ignore an answer that arrives
  // after the screen lost focus. State is only set in promise callbacks. A refresh that fails
  // keeps what is on screen.
  const load = useCallback(
    (isActive: () => boolean) => {
      if (!userId) return Promise.resolve();
      return fetchFriendsOverview(userId).then((data) => {
        if (!isActive()) return;
        if (data) {
          setLoaded({ userId, data });
          setLoadFailed(false);
        } else {
          setLoadFailed(true);
        }
      });
    },
    [userId],
  );

  // Runs whenever the screen comes into focus (also when coming back from a profile).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  // A change heard on the notifications channel (a new request, an accepted request) reloads the lists.
  useEffect(() => {
    let active = true;
    void load(() => active);
    return () => {
      active = false;
    };
  }, [changeTick, load]);

  // The search runs 300 ms after the person stops typing.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // Runs the search when the text settles and whenever the screen comes back into
  // focus (a profile may have changed how you stand with someone). An answer for an older text
  // is dropped.
  useFocusEffect(
    useCallback(() => {
      if (!userId || debounced.length < MIN_SEARCH_LENGTH) return;
      let active = true;
      searchPeople(debounced).then((result) => {
        if (active) setSearchState({ term: debounced, result });
      });
      return () => {
        active = false;
      };
    }, [userId, debounced]),
  );

  const data = userId && loaded && loaded.userId === userId ? loaded.data : null;
  const received = data ? data.received : [];
  const sent = data ? data.sent : [];
  const friends = data ? data.friends : [];
  const requestCount = received.length + sent.length;
  const activeTab: Tab = tab ?? (received.length > 0 || sent.length === 0 ? "received" : "sent");

  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const settled = searchState !== null && searchState.term === trimmed ? searchState.result : null;
  const locked = busy !== null;

  function handleChangeText(text: string) {
    setQuery(text);
    setActionError(null);
  }

  function handleSubmit() {
    // The keyboard's search key skips the 300 ms wait.
    setDebounced(trimmed);
    Keyboard.dismiss();
  }

  function handleLoadRetry() {
    setLoadFailed(false);
    void load(() => true);
  }

  function handleSearchRetry() {
    // Clears the failed result (the loading rows show) and runs the same search again.
    setSearchState(null);
    void searchAgain();
  }

  function searchAgain() {
    const term = trimmed;
    if (term.length < MIN_SEARCH_LENGTH) return Promise.resolve();
    return searchPeople(term).then((result) => setSearchState({ term, result }));
  }

  // The lists, and the search when one is open.
  const pull = usePullRefresh(() => Promise.all([load(() => true), searchAgain()]));

  // Runs one friend action. Only one runs at a time. When the database accepts it, the lists
  // change at once and are then reloaded; when it refuses, the reason is shown and the lists are
  // reloaded to show how things really stand.
  async function runAction(action: FriendAction, person: Person, afterSearch?: Relationship) {
    if (busy) return;
    setActionError(null);
    setBusy({ id: person.id, action });
    const result = await runFriendAction(action, person.id);
    setBusy(null);
    if (!result.ok) {
      setActionError(result.message);
      void load(() => true);
      return;
    }
    setLoaded((prev) =>
      prev ? { ...prev, data: applyFriendAction(prev.data, action, person) } : prev,
    );
    if (afterSearch) setSearchState((prev) => withRelationship(prev, person.id, afterSearch));
    void load(() => true);
  }

  function busyFor(person: Person): FriendAction | null {
    return busy && busy.id === person.id ? busy.action : null;
  }

  const pill =
    data && !searching ? (
      <CountPill
        count={friends.length}
        label={friends.length + (friends.length === 1 ? " friend" : " friends")}
      />
    ) : null;

  let body: ReactNode;
  if (!userId && !isLoading) {
    body = (
      <LogInPrompt
        icon="people"
        title="Log in to see your friends"
        line="Log in to find people and add them as friends."
      />
    );
  } else if (searching) {
    if (trimmed.length < MIN_SEARCH_LENGTH) {
      body = <StateBlock icon="text" line="Type 2 or more letters." />;
    } else if (settled === null) {
      body = <RowSkeleton label="Searching" />;
    } else if (!settled.ok) {
      body = <ErrorBlock onRetry={handleSearchRetry} />;
    } else if (settled.people.length === 0) {
      body = <StateBlock icon="search" title="No one found" line="Try a shorter name." />;
    } else {
      body = (
        <Card>
          {settled.people.map((person, index) => (
            <SearchRow
              key={person.id}
              person={person}
              isFirst={index === 0}
              busyAction={busyFor(person)}
              locked={locked}
              onOpen={() => openProfile(person.id)}
              onAdd={() => runAction("send", person, "request_sent")}
              onAccept={() => runAction("accept", person, "friends")}
            />
          ))}
        </Card>
      );
    }
  } else if (data === null && loadFailed) {
    body = <ErrorBlock onRetry={handleLoadRetry} />;
  } else if (data === null) {
    body = <RowSkeleton label="Loading friends" rows={4} />;
  } else {
    const requestList = activeTab === "received" ? received : sent;
    body = (
      <View>
        {requestCount > 0 ? (
          <View>
            <View className="mb-3 flex-row items-center gap-3">
              <Text
                accessibilityRole="header"
                accessibilityLabel={"Requests, " + requestCount}
                className="font-heading text-lg text-ink"
              >
                Requests
              </Text>
              <View className="min-w-[28px] items-center rounded-full bg-primary/10 px-2 py-0.5">
                <Text
                  className="font-body-medium text-sm"
                  style={{ color: colors.navy, fontVariant: ["tabular-nums"] }}
                >
                  {requestCount}
                </Text>
              </View>
            </View>
            <View accessibilityRole="tablist" className="flex-row rounded-2xl bg-primary/10 p-1">
              <SegmentButton
                label="Received"
                count={received.length}
                selected={activeTab === "received"}
                onPress={() => setTab("received")}
              />
              <SegmentButton
                label="Sent"
                count={sent.length}
                selected={activeTab === "sent"}
                onPress={() => setTab("sent")}
              />
            </View>
            <View className="mt-3">
              {requestList.length === 0 ? (
                activeTab === "received" ? (
                  <StateBlock
                    title="No requests received"
                    line="Friends who ask to connect show up here."
                  />
                ) : (
                  <StateBlock title="No requests sent" line="Find people to add as friends." />
                )
              ) : (
                <View
                  className={
                    activeTab === "received"
                      ? "overflow-hidden rounded-2xl bg-primary/10"
                      : "overflow-hidden rounded-2xl border border-line bg-card"
                  }
                >
                  {requestList.map((person, index) =>
                    activeTab === "received" ? (
                      <ReceivedRow
                        key={person.id}
                        person={person}
                        isFirst={index === 0}
                        busyAction={busyFor(person)}
                        locked={locked}
                        onOpen={() => openProfile(person.id)}
                        onAccept={() => runAction("accept", person)}
                        onDecline={() => runAction("decline", person)}
                      />
                    ) : (
                      <SentRow
                        key={person.id}
                        person={person}
                        isFirst={index === 0}
                        busyAction={busyFor(person)}
                        locked={locked}
                        onOpen={() => openProfile(person.id)}
                        onCancel={() => runAction("cancel", person)}
                      />
                    ),
                  )}
                </View>
              )}
            </View>
          </View>
        ) : null}

        <Text
          accessibilityRole="header"
          className={(requestCount > 0 ? "mt-8" : "mt-1") + " mb-1 font-heading text-lg text-ink"}
        >
          All friends
        </Text>
        {friends.length === 0 ? (
          <StateBlock icon="person-add" title="No friends yet" line="Search to add your first." />
        ) : (
          groupByLetter(friends).map((group) => (
            <View key={group.letter}>
              <Text
                accessibilityRole="header"
                className="mb-1 mt-3 px-2 font-body-medium text-sm text-muted"
              >
                {group.letter}
              </Text>
              <Card>
                {group.people.map((person, index) => (
                  <FriendRow
                    key={person.id}
                    person={person}
                    isFirst={index === 0}
                    onOpen={() => openProfile(person.id)}
                  />
                ))}
              </Card>
            </View>
          ))
        )}
      </View>
    );
  }

  return (
    <Screen
      title="Friends"
      onBack={() => goBackOr("/profile")}
      headerRight={pill}
      outOfDate={loadFailed && data !== null}
      {...pull}
      headerContent={
        userId ? (
          <View className="mt-2">
            <SearchField
              value={query}
              onChangeText={handleChangeText}
              placeholder="Find people"
              onSubmit={handleSubmit}
            />
          </View>
        ) : null
      }
    >
      {actionError ? (
        <Text accessibilityRole="alert" className="mb-3 px-1 font-body text-sm text-error">
          {actionError}
        </Text>
      ) : null}
      {body}
    </Screen>
  );
}
