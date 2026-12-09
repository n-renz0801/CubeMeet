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

import { startOwnershipTransfer } from "./community-transfers-api";
import { TransferConfirmDialog } from "./transfer-confirm-dialog";
import { loadTransferPickerData, type TransferPickerData } from "./transfer-ownership-api";

// Same values as the `primary` and `ink` tokens (icons and the spinner need plain strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
// Placeholder gray on the white field: about 4.8 to 1.
const PLACEHOLDER = "#6B7280";
// The ring around the focused search field (same as the Friends and Invite screens).
const FOCUS_RING = "rgba(255,255,255,0.6)";
const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; data: TransferPickerData };

type SearchState = { term: string; result: SearchResult };

type TransferOwnershipScreenProps = {
  communityId: string;
  userId: string;
};

// The "pick the new owner" screen (slice 3e, drawn like Invite people, picture p3e-02), owner
// only. With the search field empty it lists your friends; with 2 or more letters it lists search
// results. Any registered person can be chosen, a member or not. Choose opens the confirm dialog
// (picture p3e-05); Send request starts the transfer and returns to the Edit screen, which then
// shows the person with "Waiting for an answer".
export function TransferOwnershipScreen({ communityId, userId }: TransferOwnershipScreenProps) {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  // The person whose confirm dialog is open, whether the request is being sent, and the error
  // line of a request that failed.
  const [chosen, setChosen] = useState<Person | null>(null);
  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadTransferPickerData(communityId, userId).then((result) => {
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

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: "/communities/edit/[id]", params: { id: communityId } });
    }
  }

  async function confirmTransfer(leaveAfter: boolean) {
    if (!chosen || starting) return;
    setActionError(null);
    setStarting(true);
    const result = await startOwnershipTransfer(communityId, chosen.id, leaveAfter);
    if (result.ok) {
      // The spinner stays on until this screen is gone; the Edit screen shows the waiting row.
      goBack();
      return;
    }
    setStarting(false);
    setChosen(null);
    setActionError(result.message);
  }

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  function handleClear() {
    setQuery("");
    setDebounced("");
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

  function renderRows(people: Person[]) {
    return (
      <View className="overflow-hidden rounded-2xl bg-card">
        {people.map((person, index) => (
          <ChooseRow
            key={person.id}
            person={person}
            isFirst={index === 0}
            onChoose={() => {
              setActionError(null);
              setChosen(person);
            }}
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
        title="Only the owner can transfer ownership"
        line="Ask the owner of this community."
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
      body = renderRows(settled.people);
    }
  } else if (state.data.friends.length === 0) {
    body = (
      <StateBlock
        icon="people-outline"
        title="No friends yet"
        line="Search by name to choose anyone."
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
        {renderRows(state.data.friends)}
      </View>
    );
  }

  const showField = state.status === "ready" && state.data.isOwner;

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Transfer ownership" onBack={goBack} showBell={false}>
        {state.status === "ready" ? (
          <Text numberOfLines={2} className="mt-2 font-body text-base text-on-primary">
            {"of " + state.data.communityName}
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
              onChangeText={setQuery}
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
      {chosen ? (
        <TransferConfirmDialog
          key={chosen.id}
          person={chosen}
          loading={starting}
          onCancel={() => setChosen(null)}
          onConfirm={(leaveAfter) => void confirmTransfer(leaveAfter)}
        />
      ) : null}
    </View>
  );
}

// One person: 44 px picture, name, @username and the primary Choose button.
function ChooseRow({
  person,
  isFirst,
  onChoose,
}: {
  person: Person;
  isFirst: boolean;
  onChoose: () => void;
}) {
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Choose " + person.displayName + " as the new owner"}
        onPress={onChoose}
        className="min-h-[44px] min-w-[88px] items-center justify-center rounded-lg bg-primary px-4 active:opacity-90"
      >
        <Text className="font-body-medium text-base text-on-primary">Choose</Text>
      </Pressable>
    </View>
  );
}
