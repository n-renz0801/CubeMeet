import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { SearchField } from "@/components/ui/search-field";
import {
  fetchFriendsOverview,
  searchPeople,
  type Person,
} from "@/features/friends/friends-list-api";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import { currentUserId } from "./cubemeets-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";
import { sendOffer } from "./ownership-offers-api";
import { TransferConfirmDialog } from "./transfer-confirm-dialog";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const QUIET_TEXT = "#475066";
const MIN_SEARCH_LENGTH = 2;
const SEARCH_PAUSE_MS = 400;

type Choice = OrganizerPerson & { isOrganizer: boolean };

type LoadState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; me: string; friends: OrganizerPerson[]; organizerIds: string[] };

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

// One person to choose: the whole row is the button (no Add button). People who are already
// organizers carry a quiet "Organizer" tag (they can still be chosen).
function ChoiceRow({
  person,
  isFirst,
  onPress,
}: {
  person: Choice;
  isFirst: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        person.name +
        ", @" +
        person.username +
        (person.isOrganizer ? ", organizer" : "") +
        ". Choose as the new creator."
      }
      onPress={onPress}
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:opacity-80" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <Avatar name={person.name} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={3} className="font-body-medium text-base text-ink">
          {person.name}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {"@" + person.username}
        </Text>
      </View>
      {person.isOrganizer ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="min-h-[28px] justify-center rounded-full bg-gray-100 px-3"
        >
          <Text className="font-body-medium text-sm text-gray-600">Organizer</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
    </Pressable>
  );
}

// Screen 16 of Phase 5: Transfer ownership, the picker (route `/cubemeet-transfer?id=`), connected
// to the database. A gradient header like Organizers, a quiet intro line, a search field, then
// Friends (always) and Everyone (only after 2 letters, found with the same `search_users` function
// as the Friends screen). The person's own row never appears. A tap on a person opens the confirm
// popup; Send offer sends the offer, then the screen goes back to Organizers, which shows the
// Pending offer. Any registered user can be chosen, organizers included (PRD 5.4).
export function TransferPickerScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [load, setLoad] = useState<LoadState>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [target, setTarget] = useState<Choice | null>(null);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  const [sendError, setSendError] = useState<string | undefined>(undefined);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  // The signed-in person, their friends and the organizers load together.
  useEffect(() => {
    let cancelled = false;
    Promise.all([currentUserId(), fetchOrganizers(cubemeetId)])
      .then(async ([me, organizers]) => {
        const overview = me ? await fetchFriendsOverview(me) : null;
        return { me, organizers, overview };
      })
      .catch(() => null)
      .then((result) => {
        if (cancelled) return;
        if (!result || !result.me || !result.organizers.ok || !result.overview) {
          setLoad({ kind: "error" });
          return;
        }
        setLoad({
          kind: "ready",
          me: result.me,
          friends: result.overview.friends.map(toOrganizerPerson),
          organizerIds: result.organizers.items.map((person) => person.id),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [cubemeetId, reloadKey]);

  const trimmed = query.trim();
  const term = trimmed.toLowerCase();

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

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet-organizers", params: { id: cubemeetId } });
  }

  function onRetry() {
    setLoad({ kind: "loading" });
    setReloadKey((key) => key + 1);
  }

  function openConfirm(person: Choice) {
    setPhase("ready");
    setSendError(undefined);
    setTarget(person);
  }

  function closeConfirm() {
    if (phase === "working") return;
    setTarget(null);
    setPhase("ready");
    setSendError(undefined);
  }

  function confirmSend() {
    const person = target;
    if (!person || phase === "working") return;
    setPhase("working");
    setSendError(undefined);
    sendOffer(cubemeetId, person.id).then((result) => {
      if (!result.ok) {
        setSendError(result.message);
        setPhase("error");
        return;
      }
      setTarget(null);
      setPhase("ready");
      goBack();
    });
  }

  const me = load.kind === "ready" ? load.me : "";
  const organizerIds = load.kind === "ready" ? load.organizerIds : [];
  const friendList = load.kind === "ready" ? load.friends : [];
  const friendIds = new Set(friendList.map((person) => person.id));

  const matches = (person: OrganizerPerson) =>
    term === "" || person.name.toLowerCase().includes(term) || person.username.includes(term);
  const friends = friendList.filter((person) => person.id !== me && matches(person));

  const searchable = trimmed.length >= MIN_SEARCH_LENGTH;
  const searchDone = searchable && searchState !== null && searchState.term === trimmed;
  const searching = searchable && !searchDone;
  const searchFailed = searchDone && !searchState.ok;
  const everyone =
    searchDone && searchState.ok
      ? searchState.people.filter((person) => person.id !== me && !friendIds.has(person.id))
      : [];
  const needMoreLetters = term.length > 0 && !searchable;
  const nothingFound =
    searchDone && searchState.ok && friends.length === 0 && everyone.length === 0;

  function rowsOf(people: OrganizerPerson[]) {
    return people.map((person, index) => (
      <ChoiceRow
        key={person.id}
        person={{ ...person, isOrganizer: organizerIds.includes(person.id) }}
        isFirst={index === 0}
        onPress={() => openConfirm({ ...person, isOrganizer: organizerIds.includes(person.id) })}
      />
    ));
  }

  let body: ReactNode;
  if (load.kind === "loading") {
    body = (
      <View
        accessible
        accessibilityLabel="Loading people"
        accessibilityState={{ busy: true }}
        style={CARD_SHADOW}
        className="items-center rounded-2xl bg-card px-6 py-8"
      >
        <ActivityIndicator color={PRIMARY} />
      </View>
    );
  } else if (load.kind === "error") {
    body = (
      <View
        accessibilityRole="alert"
        className="items-center px-4 py-6"
        style={{ backgroundColor: ERROR_FILL, borderRadius: 16, borderCurve: "continuous" }}
      >
        <Ionicons name="alert-circle-outline" size={36} color={ERROR} />
        <Text className="mt-2 text-center font-body-medium text-base" style={{ color: ERROR }}>
          {"Couldn\u2019t load people. Try again."}
        </Text>
        <View className="mt-4 self-stretch">
          <PillButton label="Try again" onPress={onRetry} variant="primary" icon="refresh" />
        </View>
      </View>
    );
  } else {
    body = (
      <>
        <Text className="px-1 font-body text-base leading-6 text-gray-600">
          Choose the new creator.
        </Text>
        <View className="mt-4">
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name or username"
            maxLength={60}
          />
        </View>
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
            Type 2 letters to search everyone.
          </Text>
        ) : null}
        {nothingFound ? (
          <Text className="mt-6 text-center font-body text-base text-gray-600">
            No one found. Try a shorter name.
          </Text>
        ) : null}
      </>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader title="Transfer ownership" onBack={goBack} solidBack showBell={false} />

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
          backgroundColor: CREATE_PAGE_BG,
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>

      <TransferConfirmDialog
        visible={target !== null}
        name={target?.name ?? ""}
        phase={phase}
        failedText={sendError}
        onCancel={closeConfirm}
        onConfirm={confirmSend}
      />
    </View>
  );
}
