import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { SearchField } from "@/components/ui/search-field";
import {
  fetchFriendsOverview,
  searchPeople,
  type Person,
} from "@/features/friends/friends-list-api";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { currentUserId } from "./cubemeets-api";
import { PersonRow } from "./organizer-parts";
import { appointOrganizer, type OrganizerPerson } from "./organizers-api";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
// The "Added" chip: dark green on pale green (same family as the Ongoing chip, above 4.5 to 1).
const ADDED_FILL = "#DCFCE7";
const ADDED_TEXT = "#166534";
const SHEET_RADIUS = 28;
const MIN_SEARCH_LENGTH = 2;
const SEARCH_PAUSE_MS = 400;

type FriendsState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; people: OrganizerPerson[] };

// The result of the search for `term`; a result for an older term is ignored.
type SearchState =
  { term: string; ok: true; people: OrganizerPerson[] } | { term: string; ok: false };

function toOrganizerPerson(person: Person): OrganizerPerson {
  return {
    id: person.id,
    name: person.displayName,
    username: person.username ?? "",
    avatarPath: person.avatarPath,
  };
}

function Group({
  icon,
  title,
  children,
}: {
  icon: "people-outline" | "globe-outline";
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="mt-4">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Ionicons name={icon} size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {children}
      </View>
    </View>
  );
}

// Screen 15, Add an organizer, as a modal bottom sheet over the Organizers screen. A search field,
// then Friends (always listed, filtered by the search) and Everyone (only after 2 or more letters,
// found with the same `search_users` function as the Friends screen; people already shown under
// Friends are left out). Each row ends with Add, "Organizer" (already one), "Creator", or "Added"
// (just now). Appointment needs no acceptance (PRD 5.3), so Add is one tap with no confirm step
// (my choice); a failed Add shows its message above the lists.
export function AddOrganizerSheet({
  visible,
  cubemeetId,
  creatorId,
  organizerIds,
  onClose,
  onAdd,
}: {
  visible: boolean;
  cubemeetId: string;
  creatorId: string;
  organizerIds: string[];
  onClose: () => void;
  onAdd: (person: OrganizerPerson) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [friendsState, setFriendsState] = useState<FriendsState>({ kind: "loading" });
  const [searchState, setSearchState] = useState<SearchState | null>(null);

  const trimmed = query.trim();
  const term = trimmed.toLowerCase();

  // Your friends load each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    currentUserId()
      .then((userId) => (userId ? fetchFriendsOverview(userId) : null))
      .catch(() => null)
      .then((overview) => {
        if (cancelled) return;
        setFriendsState(
          overview
            ? { kind: "ready", people: overview.friends.map(toOrganizerPerson) }
            : { kind: "error" },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  // Everyone is searched after a short pause in typing.
  useEffect(() => {
    if (trimmed.length < MIN_SEARCH_LENGTH) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPeople(trimmed)
        .then((result) => {
          if (cancelled) return;
          setSearchState(
            result.ok
              ? { term: trimmed, ok: true, people: result.people.map(toOrganizerPerson) }
              : { term: trimmed, ok: false },
          );
        })
        .catch(() => {
          if (!cancelled) setSearchState({ term: trimmed, ok: false });
        });
    }, SEARCH_PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed]);

  const matches = (person: OrganizerPerson) =>
    term === "" || person.name.toLowerCase().includes(term) || person.username.includes(term);
  const friendList = friendsState.kind === "ready" ? friendsState.people : [];
  const friends = friendList.filter(matches);
  const friendIds = new Set(friendList.map((person) => person.id));

  const searchable = trimmed.length >= MIN_SEARCH_LENGTH;
  const searchDone = searchable && searchState !== null && searchState.term === trimmed;
  const searching = searchable && !searchDone;
  const searchFailed = searchDone && !searchState.ok;
  const everyone =
    searchDone && searchState.ok
      ? searchState.people.filter((person) => !friendIds.has(person.id))
      : [];
  const needMoreLetters = term.length > 0 && !searchable;
  const nothingFound =
    searchDone && searchState.ok && friends.length === 0 && everyone.length === 0;

  function handleClose() {
    setQuery("");
    setErrorText(null);
    setAddedIds([]);
    onClose();
  }

  function add(person: OrganizerPerson) {
    if (busyId !== null) return;
    setErrorText(null);
    setBusyId(person.id);
    appointOrganizer(cubemeetId, person.id).then((result) => {
      setBusyId(null);
      if (!result.ok) {
        setErrorText(result.message);
        return;
      }
      setAddedIds((previous) => [...previous, person.id]);
      onAdd(person);
    });
  }

  function rightOf(person: OrganizerPerson): ReactNode {
    if (person.id === creatorId) {
      return <Text className="pr-2 font-body text-base text-gray-600">Creator</Text>;
    }
    if (organizerIds.includes(person.id)) {
      if (addedIds.includes(person.id)) {
        return (
          <View
            accessible
            accessibilityLabel={person.name + " was added as an organizer"}
            className="min-h-[36px] flex-row items-center gap-1 rounded-full px-3"
            style={{ backgroundColor: ADDED_FILL }}
          >
            <Ionicons name="checkmark" size={18} color={ADDED_TEXT} />
            <Text className="font-body-medium text-sm" style={{ color: ADDED_TEXT }}>
              Added
            </Text>
          </View>
        );
      }
      return (
        <View className="min-h-[36px] justify-center rounded-full bg-gray-100 px-3">
          <Text className="font-body-medium text-sm text-gray-600">Organizer</Text>
        </View>
      );
    }
    const busy = busyId === person.id;
    const locked = busyId !== null && !busy;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Add " + person.name + " as an organizer"}
        accessibilityState={{ busy, disabled: locked }}
        onPress={busy || locked ? undefined : () => add(person)}
        className={
          "min-h-[44px] min-w-[76px] items-center justify-center rounded-[10px] bg-primary px-4 active:opacity-90" +
          (locked ? " opacity-60" : "")
        }
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text className="font-body-medium text-base text-on-primary">Add</Text>
        )}
      </Pressable>
    );
  }

  function rowsOf(people: OrganizerPerson[]) {
    return people.map((person, index) => (
      <PersonRow
        key={person.id}
        person={person}
        isFirst={index === 0}
        creator={person.id === creatorId}
        right={rightOf(person)}
      />
    ));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close add an organizer"
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-3">
              <Text
                accessibilityRole="header"
                className="font-heading-extrabold text-[22px] text-ink"
              >
                Add an organizer
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={handleClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </Pressable>
            </View>
            <View className="px-4">
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder="Search people"
                maxLength={60}
              />
            </View>

            <ScrollView
              style={{ maxHeight: height * 0.55 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
              keyboardShouldPersistTaps="handled"
            >
              {errorText ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    backgroundColor: ERROR_BOX,
                    borderRadius: 10,
                    borderCurve: "continuous",
                  }}
                  className="mt-4 flex-row items-center gap-3 px-3 py-3"
                >
                  <Ionicons name="alert-circle" size={22} color={ERROR} />
                  <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                    {errorText}
                  </Text>
                </View>
              ) : null}

              {friendsState.kind === "loading" ? (
                <View
                  accessible
                  accessibilityLabel="Loading your friends"
                  accessibilityState={{ busy: true }}
                  className="mt-6 items-center"
                >
                  <ActivityIndicator color={PRIMARY} />
                </View>
              ) : null}
              {friendsState.kind === "error" ? (
                <Text className="mt-4 px-1 font-body text-sm text-gray-600">
                  {"Couldn\u2019t load your friends. You can still search everyone."}
                </Text>
              ) : null}
              {friends.length > 0 ? (
                <Group icon="people-outline" title="Friends">
                  {rowsOf(friends)}
                </Group>
              ) : null}
              {everyone.length > 0 ? (
                <Group icon="globe-outline" title="Everyone">
                  {rowsOf(everyone)}
                </Group>
              ) : null}
              {searching ? (
                <View
                  accessible
                  accessibilityLabel="Searching"
                  accessibilityState={{ busy: true }}
                  className="mt-4 items-center"
                >
                  <ActivityIndicator color={PRIMARY} />
                </View>
              ) : null}
              {searchFailed ? (
                <Text className="mt-4 px-1 font-body text-sm text-gray-600">
                  {"Couldn\u2019t search right now. Try again in a moment."}
                </Text>
              ) : null}
              {needMoreLetters ? (
                <Text className="mt-4 px-1 font-body text-sm text-gray-600">
                  Type 2 or more letters to search everyone.
                </Text>
              ) : null}
              {nothingFound ? (
                <Text className="mt-6 text-center font-body text-base text-gray-600">
                  No one found. Try a shorter name.
                </Text>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
