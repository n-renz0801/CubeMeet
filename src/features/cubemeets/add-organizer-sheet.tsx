import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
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

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PersonRow } from "./organizer-parts";
import { SAMPLE_EVERYONE, SAMPLE_FRIENDS, type OrganizerPerson } from "./organizers-sample-data";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
// The "Added" chip: dark green on pale green (same family as the Ongoing chip, above 4.5 to 1).
const ADDED_FILL = "#DCFCE7";
const ADDED_TEXT = "#166534";
const SHEET_RADIUS = 28;
const SHELL_DELAY_MS = 600;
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

// Screen 15, Add an organizer, as a modal bottom sheet over the Organizers screen (picture made
// with another AI, session 61). A search field, then Friends (always listed, filtered by the
// search) and Everyone (only after 2 or more letters, my choice, like the community invitations).
// Each row ends with Add, "Organizer" (already one), "Creator", or "Added" (just now). Shell:
// Add waits 600 ms and then adds the person on screen only; there is no database yet. Appointment
// needs no acceptance (PRD 5.3), so Add is one tap with no confirm step (my choice).
export function AddOrganizerSheet({
  visible,
  creatorId,
  organizerIds,
  onClose,
  onAdd,
}: {
  visible: boolean;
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
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const term = query.trim().toLowerCase();
  const matches = (person: OrganizerPerson) =>
    term === "" || person.name.toLowerCase().includes(term) || person.username.includes(term);
  const friends = SAMPLE_FRIENDS.filter(matches);
  const everyone = term.length >= MIN_SEARCH_LENGTH ? SAMPLE_EVERYONE.filter(matches) : [];
  const needMoreLetters = term.length > 0 && term.length < MIN_SEARCH_LENGTH;
  const nothingFound =
    term.length >= MIN_SEARCH_LENGTH && friends.length === 0 && everyone.length === 0;

  function handleClose() {
    setQuery("");
    onClose();
  }

  function add(person: OrganizerPerson) {
    if (busyId !== null) return;
    setBusyId(person.id);
    timer.current = setTimeout(() => {
      setBusyId(null);
      setAddedIds((previous) => [...previous, person.id]);
      onAdd(person);
    }, SHELL_DELAY_MS);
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
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
