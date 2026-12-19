import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { SearchField } from "@/components/ui/search-field";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { TransferConfirmDialog } from "./transfer-confirm-dialog";
import {
  PICKER_SHELL_STATE,
  SEND_SHELL_RESULT,
  SHELL_DELAY_MS,
  SHELL_EVERYONE,
  SHELL_FRIENDS,
  setShellOffer,
  type ShellPerson,
} from "./transfer-shell";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const QUIET_TEXT = "#475066";
const MIN_SEARCH_LENGTH = 2;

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
  person: ShellPerson;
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

// Screen 16 of Phase 5: Transfer ownership, the picker (route `/cubemeet-transfer?id=`; picture
// made with another AI, session 63; SHELL with sample people and a fake send, no database).
// A gradient header like Organizers, a quiet intro line, a search field, then Friends (always)
// and Everyone (only after 2 letters). A tap on a person opens the confirm popup; Send offer
// shows a spinner, then the screen goes back to Organizers, which now shows the Pending offer.
// The picture's Add buttons, its "Loading more users" line and its Signed out frame were NOT
// used (written decisions win: a tap on the row chooses; there is no paging; a signed-out person
// cannot reach this screen).
export function TransferPickerScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<ShellPerson | null>(null);
  const [phase, setPhase] = useState<ManagePhase>("ready");

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet-organizers", params: { id: cubemeetId } });
  }

  function openConfirm(person: ShellPerson) {
    setPhase("ready");
    setTarget(person);
  }

  function closeConfirm() {
    if (phase === "working") return;
    setTarget(null);
    setPhase("ready");
  }

  // Shell: a fake wait, then the offer is saved in the shell store and the screen goes back (or
  // the failed frame, see SEND_SHELL_RESULT).
  function confirmSend() {
    const person = target;
    if (!person || phase === "working") return;
    setPhase("working");
    setTimeout(() => {
      if (SEND_SHELL_RESULT === "fail") {
        setPhase("error");
        return;
      }
      setShellOffer({ cubemeetId, to: person, sentAt: new Date().toISOString() });
      setTarget(null);
      setPhase("ready");
      goBack();
    }, SHELL_DELAY_MS);
  }

  const trimmed = query.trim();
  const term = trimmed.toLowerCase();
  const searchable = trimmed.length >= MIN_SEARCH_LENGTH;
  const matches = (person: ShellPerson) =>
    term === "" || person.name.toLowerCase().includes(term) || person.username.includes(term);
  const friends = SHELL_FRIENDS.filter(matches);
  const everyone = searchable ? SHELL_EVERYONE.filter(matches) : [];
  const needMoreLetters = term.length > 0 && !searchable;
  const nothingFound = searchable && friends.length === 0 && everyone.length === 0;

  function rowsOf(people: ShellPerson[]) {
    return people.map((person, index) => (
      <ChoiceRow
        key={person.id}
        person={person}
        isFirst={index === 0}
        onPress={() => openConfirm(person)}
      />
    ));
  }

  let body: ReactNode;
  if (PICKER_SHELL_STATE === "loading") {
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
  } else if (PICKER_SHELL_STATE === "error") {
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
          <PillButton
            label="Try again"
            onPress={() => undefined}
            variant="primary"
            icon="refresh"
          />
        </View>
      </View>
    );
  } else {
    body = (
      <>
        <Text className="px-1 font-body text-base leading-6 text-gray-600">
          Choose who should become the creator.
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
        onCancel={closeConfirm}
        onConfirm={confirmSend}
      />
    </View>
  );
}
