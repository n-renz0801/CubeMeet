import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

import {
  applyFriendAction,
  fetchFriendsOverview,
  searchPeople,
  type FriendsOverview,
  type Person,
  type SearchResult,
} from "./friends-list-api";
import { runFriendAction, type FriendAction, type Relationship } from "./people-api";
import { FriendRow, ReceivedRow, SearchRow, SentRow } from "./people-rows";

// Same values as the `primary`, `error` and `ink` tokens and the header navy (icons, the
// spinner and the placeholder need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
const INK = "#151A24";
// Placeholder gray on the white field: about 4.8 to 1.
const PLACEHOLDER = "#6B7280";
// The count pill on the gradient: navy at 30 percent with white text (the same fill as the
// Friends chip on another person's profile; white at 20 percent measured below 4.5 to 1).
const PILL_FILL = "rgba(11,31,102,0.30)";
// The ring around the focused search field (about 3.4 to 1 against the gradient).
const FOCUS_RING = "rgba(255,255,255,0.6)";
const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;

type IconName = ComponentProps<typeof Ionicons>["name"];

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

// "A", "B", ... by the first letter of the display name; names that start with a digit, a symbol
// or an emoji go under "#", which comes last.
function letterOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? "";
  return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : "#";
}

export function groupByLetter(people: Person[]): { letter: string; people: Person[] }[] {
  const groups = new Map<string, Person[]>();
  for (const person of people) {
    const letter = letterOf(person.displayName);
    const list = groups.get(letter);
    if (list) list.push(person);
    else groups.set(letter, [person]);
  }
  return Array.from(groups.entries())
    .map(([letter, list]) => ({ letter, people: list }))
    .sort((a, b) => {
      if (a.letter === "#") return 1;
      if (b.letter === "#") return -1;
      return a.letter.localeCompare(b.letter);
    });
}

// A short state on the sheet itself (empty, nothing found, hint, error): centered, no card.
export function StateBlock({
  icon,
  title,
  line,
  children,
}: {
  icon?: IconName;
  title?: string;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <View className="items-center px-6 py-8">
      {icon ? <Ionicons name={icon} size={28} color={PRIMARY} /> : null}
      {title ? (
        <Text className="mt-2 text-center font-heading text-xl text-ink">{title}</Text>
      ) : null}
      {line ? (
        <Text
          className={(title ? "mt-1" : "mt-2") + " text-center font-body text-base text-gray-600"}
        >
          {line}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function ErrorBlock({ onRetry }: { onRetry: () => void }) {
  return (
    <StateBlock>
      <View className="flex-row items-center gap-2">
        <Ionicons name="alert-circle-outline" size={20} color={ERROR} />
        <Text accessibilityRole="alert" className="font-body text-base text-error">
          {"Couldn't load. Try again."}
        </Text>
      </View>
      <View className="mt-4 w-40">
        <Button label="Try again" variant="tonal" onPress={onRetry} />
      </View>
    </StateBlock>
  );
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
        "min-h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-xl" +
        (selected ? " bg-card" : "")
      }
    >
      <Text
        className={
          selected ? "font-body-medium text-base" : "font-body-medium text-base text-gray-600"
        }
        style={selected ? { color: NAVY } : undefined}
      >
        {label}
      </Text>
      <View
        className={
          "min-w-[24px] items-center rounded-full px-2 py-0.5 " +
          (selected ? "bg-primary/10" : "bg-gray-200")
        }
      >
        <Text
          className="font-body-medium text-sm"
          style={{ color: selected ? NAVY : "#374151", fontVariant: ["tabular-nums"] }}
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
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const { changeTick } = useUnreadNotifications();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // null means "not chosen yet": the first tab with something in it is shown.
  const [tab, setTab] = useState<Tab | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState<{ id: string; action: FriendAction } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  // Loads the requests and the friends. `isActive` lets the caller ignore an answer that arrives
  // after the screen lost focus. State is only set in promise callbacks. A refresh that fails
  // keeps what is on screen.
  const load = useCallback(
    (isActive: () => boolean) => {
      if (!userId) return;
      fetchFriendsOverview(userId).then((data) => {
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

  // Runs whenever the screen comes into focus (also when coming back from a profile). The header
  // is blue behind the status bar, so its icons turn white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setStatusBarStyle("light");
      load(() => active);
      return () => {
        active = false;
        setStatusBarStyle("dark");
      };
    }, [load]),
  );

  // A change heard on the notifications channel (a new request, an accepted request) reloads the lists.
  useEffect(() => {
    let active = true;
    load(() => active);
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

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function handleChangeText(text: string) {
    setQuery(text);
    setActionError(null);
  }

  function handleClear() {
    setQuery("");
    setDebounced("");
    setActionError(null);
    inputRef.current?.focus();
  }

  function handleSubmit() {
    // The keyboard's search key skips the 300 ms wait.
    setDebounced(trimmed);
    Keyboard.dismiss();
  }

  function handleLoadRetry() {
    setLoadFailed(false);
    load(() => true);
  }

  function handleSearchRetry() {
    // Clears the failed result (the spinner shows) and runs the same search again.
    const term = trimmed;
    setSearchState(null);
    searchPeople(term).then((result) => setSearchState({ term, result }));
  }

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
      load(() => true);
      return;
    }
    setLoaded((prev) =>
      prev ? { ...prev, data: applyFriendAction(prev.data, action, person) } : prev,
    );
    if (afterSearch) setSearchState((prev) => withRelationship(prev, person.id, afterSearch));
    load(() => true);
  }

  function busyFor(person: Person): FriendAction | null {
    return busy && busy.id === person.id ? busy.action : null;
  }

  const pill =
    data && !searching ? (
      <View
        accessible
        accessibilityLabel={friends.length + (friends.length === 1 ? " friend" : " friends")}
        className="rounded-full px-3 py-1"
        style={{ backgroundColor: PILL_FILL }}
      >
        <Text
          className="font-body-medium text-sm text-on-primary"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {friends.length > 99 ? "99+" : friends.length}
        </Text>
      </View>
    ) : null;

  let body: ReactNode;
  if (!userId) {
    body = (
      <StateBlock>
        <Text className="text-center font-body text-base text-gray-600">
          Log in to see your friends.
        </Text>
      </StateBlock>
    );
  } else if (searching) {
    if (trimmed.length < MIN_SEARCH_LENGTH) {
      body = <StateBlock icon="text-outline" line="Type 2 or more letters." />;
    } else if (settled === null) {
      body = (
        <StateBlock>
          <ActivityIndicator accessibilityLabel="Searching" color={PRIMARY} />
          <Text className="mt-3 font-body text-base text-gray-600">Searching...</Text>
        </StateBlock>
      );
    } else if (!settled.ok) {
      body = <ErrorBlock onRetry={handleSearchRetry} />;
    } else if (settled.people.length === 0) {
      body = <StateBlock icon="search-outline" title="No one found" line="Try a shorter name." />;
    } else {
      body = (
        <View className="overflow-hidden rounded-[20px] bg-card">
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
        </View>
      );
    }
  } else if (data === null && loadFailed) {
    body = <ErrorBlock onRetry={handleLoadRetry} />;
  } else if (data === null) {
    body = (
      <StateBlock>
        <ActivityIndicator accessibilityLabel="Loading friends" color={PRIMARY} />
      </StateBlock>
    );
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
                className="font-heading text-xl text-ink"
              >
                Requests
              </Text>
              <View className="min-w-[28px] items-center rounded-full bg-primary/10 px-2 py-0.5">
                <Text
                  className="font-body-medium text-sm"
                  style={{ color: NAVY, fontVariant: ["tabular-nums"] }}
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
                      ? "overflow-hidden rounded-[20px] bg-primary/10"
                      : "overflow-hidden rounded-[20px] bg-card"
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
          className={(requestCount > 0 ? "mt-8" : "mt-1") + " mb-1 font-heading text-xl text-ink"}
        >
          All friends
        </Text>
        {friends.length === 0 ? (
          <StateBlock
            icon="person-add-outline"
            title="No friends yet"
            line="Search to add your first."
          />
        ) : (
          groupByLetter(friends).map((group) => (
            <View key={group.letter}>
              <Text
                accessibilityRole="header"
                className="mb-1 mt-3 px-2 font-body-medium text-sm text-gray-600"
              >
                {group.letter}
              </Text>
              <View className="overflow-hidden rounded-[20px] bg-card">
                {group.people.map((person, index) => (
                  <FriendRow
                    key={person.id}
                    person={person}
                    isFirst={index === 0}
                    onOpen={() => openProfile(person.id)}
                  />
                ))}
              </View>
            </View>
          ))
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Friends" onBack={goBack} showBell={false} right={pill}>
        {userId ? (
          <View
            className="mt-4 h-[54px] flex-row items-center rounded-2xl bg-card pl-3"
            style={{ borderWidth: 3, borderColor: focused ? FOCUS_RING : "transparent" }}
          >
            <Ionicons name="search" size={22} color={PRIMARY} />
            <TextInput
              ref={inputRef}
              accessibilityLabel="Find people"
              placeholder="Find people"
              placeholderTextColor={PLACEHOLDER}
              value={query}
              onChangeText={handleChangeText}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={handleSubmit}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={60}
              className="ml-2 h-12 flex-1 p-0 font-body text-base text-ink"
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={handleClear}
                className="h-11 w-11 items-center justify-center"
              >
                <Ionicons name="close" size={22} color={INK} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </GradientHeader>

      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">
          {actionError ? (
            <Text accessibilityRole="alert" className="mb-3 px-1 font-body text-sm text-error">
              {actionError}
            </Text>
          ) : null}
          {body}
        </View>
      </ScrollView>
    </View>
  );
}
