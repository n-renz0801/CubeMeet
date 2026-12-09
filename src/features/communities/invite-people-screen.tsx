import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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

import { Avatar } from "@/components/ui/avatar";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { searchPeople, type Person, type SearchResult } from "@/features/friends/friends-list-api";
import { ErrorBlock, StateBlock } from "@/features/friends/friends-screen";

import { inviteToCommunity } from "./community-invitations-api";
import { respondToJoinRequest, type MembershipResult } from "./community-membership-api";
import { loadInviteData, loadInviteSets, type InviteData } from "./invite-people-api";

// Same values as the `primary` and `ink` tokens (icons and the spinner need plain strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
// Placeholder gray on the white field: about 4.8 to 1.
const PLACEHOLDER = "#6B7280";
// The ring around the focused search field (same as the Friends screen).
const FOCUS_RING = "rgba(255,255,255,0.6)";
const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; data: InviteData };

type SearchState = { term: string; result: SearchResult };

// How one person stands with this community, which decides the right side of their row.
type RowStatus = "none" | "invited" | "requested" | "member";

type Busy = { id: string; kind: "invite" | "accept" };

type InvitePeopleScreenProps = {
  communityId: string;
  userId: string;
};

// The Invite people screen (approved picture p3e-02, slice 3e), owner only. With the search field
// empty it lists your friends; with 2 or more letters it lists search results. Each row has
// Invite, Invited, Member, or Accept (for someone who asked to join).
export function InvitePeopleScreen({ communityId, userId }: InvitePeopleScreenProps) {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    let cancelled = false;
    loadInviteData(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status === "ok") setState({ status: "ready", data: result.data });
      else setState({ status: result.status });
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  // The search runs 300 ms after the person stops typing.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debounced.length < MIN_SEARCH_LENGTH) return;
    let active = true;
    searchPeople(debounced).then((result) => {
      if (active) setSearchState({ term: debounced, result });
    });
    return () => {
      active = false;
    };
  }, [debounced]);

  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const settled = searchState !== null && searchState.term === trimmed ? searchState.result : null;
  const locked = busy !== null;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/communities");
  }

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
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

  function handleSearchRetry() {
    const term = trimmed;
    setSearchState(null);
    searchPeople(term).then((result) => setSearchState({ term, result }));
  }

  function statusOf(data: InviteData, personId: string): RowStatus {
    if (data.memberIds.includes(personId)) return "member";
    if (data.requestIds.includes(personId)) return "requested";
    if (data.invitedIds.includes(personId)) return "invited";
    return "none";
  }

  // Runs one action. Only one runs at a time. On success the row changes at once; either way the
  // groups are then reloaded quietly, so the row shows how things really stand.
  async function runAction(kind: Busy["kind"], person: Person) {
    if (busy || state.status !== "ready") return;
    setActionError(null);
    setBusy({ id: person.id, kind });
    const result: MembershipResult =
      kind === "invite"
        ? await inviteToCommunity(communityId, person.id)
        : await respondToJoinRequest(communityId, person.id, true);
    setBusy(null);
    if (result.ok) {
      setState((previous) => {
        if (previous.status !== "ready") return previous;
        const data = previous.data;
        if (kind === "invite") {
          return {
            status: "ready",
            data: { ...data, invitedIds: [...data.invitedIds, person.id] },
          };
        }
        return {
          status: "ready",
          data: {
            ...data,
            memberIds: [...data.memberIds, person.id],
            requestIds: data.requestIds.filter((id) => id !== person.id),
          },
        };
      });
    } else {
      setActionError(result.message);
    }
    loadInviteSets(communityId).then((reloaded) => {
      if (!reloaded.ok) return;
      setState((previous) =>
        previous.status === "ready"
          ? { status: "ready", data: { ...previous.data, ...reloaded.sets } }
          : previous,
      );
    });
  }

  function renderRows(people: Person[], data: InviteData) {
    return (
      <View className="overflow-hidden rounded-2xl bg-card">
        {people.map((person, index) => (
          <InviteRow
            key={person.id}
            person={person}
            isFirst={index === 0}
            status={statusOf(data, person.id)}
            busyKind={busy && busy.id === person.id ? busy.kind : null}
            locked={locked}
            onInvite={() => void runAction("invite", person)}
            onAccept={() => void runAction("accept", person)}
          />
        ))}
      </View>
    );
  }

  let body: ReactNode;
  if (state.status === "loading") {
    body = (
      <StateBlock>
        <ActivityIndicator accessibilityLabel="Loading" color={PRIMARY} />
      </StateBlock>
    );
  } else if (state.status === "error") {
    body = <ErrorBlock onRetry={retry} />;
  } else if (state.status === "not_found") {
    body = (
      <StateBlock
        icon="alert-circle-outline"
        title="Community not found"
        line="It may have been deleted."
      />
    );
  } else if (!state.data.isOwner) {
    body = (
      <StateBlock
        icon="lock-closed-outline"
        title="Only the owner can invite"
        line="Ask the owner of this community to invite people."
      />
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
      body = renderRows(settled.people, state.data);
    }
  } else if (state.data.friends.length === 0) {
    body = (
      <StateBlock
        icon="person-add-outline"
        title="No friends yet"
        line="Search by name to invite anyone."
      />
    );
  } else {
    body = (
      <View>
        <View className="mb-3 flex-row items-center">
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Ionicons name="people-outline" size={22} color={PRIMARY} />
          </View>
          <Text
            accessibilityRole="header"
            className="ml-2 font-heading-extrabold text-[18px] leading-6 text-ink"
          >
            Friends
          </Text>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="ml-2 min-w-[28px] items-center rounded-full bg-gray-200 px-2 py-0.5"
          >
            <Text
              className="font-body-semibold text-sm text-ink"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {state.data.friends.length.toLocaleString("en-US")}
            </Text>
          </View>
        </View>
        {renderRows(state.data.friends, state.data)}
      </View>
    );
  }

  const showField = state.status === "ready" && state.data.isOwner;

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Invite people" onBack={goBack} showBell={false}>
        {state.status === "ready" ? (
          <Text numberOfLines={2} className="mt-2 font-body text-base text-on-primary">
            {"to " + state.data.communityName}
          </Text>
        ) : null}
        {showField ? (
          <View
            className="mt-4 h-[54px] flex-row items-center rounded-2xl bg-card pl-3"
            style={{ borderWidth: 3, borderColor: focused ? FOCUS_RING : "transparent" }}
          >
            <Ionicons name="search" size={22} color={PRIMARY} />
            <TextInput
              ref={inputRef}
              accessibilityLabel="Find anyone by name"
              placeholder="Find anyone by name"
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

type InviteRowProps = {
  person: Person;
  isFirst: boolean;
  status: RowStatus;
  // The action running for THIS person, if any.
  busyKind: Busy["kind"] | null;
  // Some action is running (for anyone): every other button is dimmed.
  locked: boolean;
  onInvite: () => void;
  onAccept: () => void;
};

// One person: 44 px picture, name, @username and, on the right, one action or one state.
function InviteRow({
  person,
  isFirst,
  status,
  busyKind,
  locked,
  onInvite,
  onAccept,
}: InviteRowProps) {
  let right: ReactNode;
  if (status === "none") {
    right = (
      <RowAction
        label="Invite"
        accessibilityLabel={"Invite " + person.displayName + " to this community"}
        loading={busyKind === "invite"}
        disabled={locked && busyKind !== "invite"}
        onPress={onInvite}
      />
    );
  } else if (status === "requested") {
    right = (
      <RowAction
        label="Accept"
        accessibilityLabel={"Accept the join request from " + person.displayName}
        loading={busyKind === "accept"}
        disabled={locked && busyKind !== "accept"}
        onPress={onAccept}
      />
    );
  } else {
    right = (
      <Text className="pr-2 font-body text-base text-gray-600">
        {status === "invited" ? "Invited" : "Member"}
      </Text>
    );
  }

  return (
    <View
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Avatar name={person.displayName} path={person.avatarPath} size={44} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {person.displayName}
        </Text>
        {person.username ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            {"@" + person.username}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

// The primary text button of a row (Invite, Accept): 44 px high, wide enough that the spinner
// does not make the row jump.
function RowAction({
  label,
  accessibilityLabel,
  loading,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: loading, disabled }}
      onPress={loading || disabled ? undefined : onPress}
      className={
        "min-h-[44px] min-w-[88px] items-center justify-center rounded-lg bg-primary px-4 active:opacity-90" +
        (disabled ? " opacity-60" : "")
      }
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text className="font-body-medium text-base text-on-primary">{label}</Text>
      )}
    </Pressable>
  );
}
