import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { StateBlock } from "@/features/friends/friends-screen";

import { EventIcon } from "./event-icon";
import { CreatorTag, PersonRow } from "./organizer-parts";
import { ParticipantRemovalSheet } from "./participant-removal-sheet";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import type { Participant, ParticipantRole } from "./participants-api";
import { removeParticipant, removeParticipantEvent } from "./remove-participant-api";
import { RemoveParticipantDialog } from "./remove-participant-dialog";
import { useParticipants } from "./use-participants";
import { useRemovalRights } from "./use-removal-rights";

// Plain color strings (icons, placeholders and styles need them): the `primary` and `ink` tokens,
// the header navy, the tag colors of the Creator tag, the skeleton color, and the search field
// look of the Friends screen.
const PRIMARY = "#2457F5";
const INK = "#151A24";
const NAVY = "#1B3FB8";
const TAG_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";
const BONE = "#DDE5F7";
// The red of the remove button (the error token).
const ERROR = "#C62828";
// Placeholder gray on the white field: about 4.8 to 1.
const PLACEHOLDER = "#6B7280";
// The ring around the focused search field (about 3.4 to 1 against the gradient).
const FOCUS_RING = "rgba(255,255,255,0.6)";
const NO_MATCH_LINE = "Check the spelling or try part of the name.";

// The Organizer tag looks like the Creator tag of the Organizers screen.
function OrganizerTag() {
  return (
    <View
      className="rounded-full px-2.5 py-1"
      style={{ backgroundColor: TAG_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
    >
      <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
        Organizer
      </Text>
    </View>
  );
}

function roleTag(role: ParticipantRole): ReactNode {
  if (role === "creator") return <CreatorTag />;
  if (role === "organizer") return <OrganizerTag />;
  return null;
}

// The remove button at the right edge of a row: a 44 px pale red circle with a filled icon (the
// shape of the shared destructive pill, my choice, unconfirmed).
function RemoveButton({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Remove " + name}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-error/10 active:bg-error/20"
    >
      <Ionicons name="person-remove" size={20} color={ERROR} />
    </Pressable>
  );
}

// The icons of a person's events. Hidden from screen readers: the row's label names them.
function EventIcons({ person }: { person: Participant }) {
  if (person.events.length === 0) return null;
  return (
    <View className="mt-1.5 flex-row flex-wrap gap-2">
      {person.events.map((event) => (
        <EventIcon key={event.code} code={event.code} size={18} hidden />
      ))}
    </View>
  );
}

function ListSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading the participants"
      accessibilityState={{ busy: true }}
      style={CARD_SHADOW}
      className="overflow-hidden rounded-2xl bg-card"
    >
      {[0, 1, 2, 3].map((row) => (
        <View
          key={row}
          className={
            "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
            (row === 0 ? "" : " border-t border-ink/[0.08]")
          }
        >
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: BONE }} />
          <View className="flex-1 gap-2">
            <View style={{ width: "55%", height: 14, borderRadius: 8, backgroundColor: BONE }} />
            <View style={{ width: "35%", height: 12, borderRadius: 8, backgroundColor: BONE }} />
          </View>
        </View>
      ))}
    </View>
  );
}

// The Participants screen (Phase 6 slice 6b, route `/cubemeet-participants?id=`): gradient header
// like the Friends screen with the title "Participants (n)" and a search field, then one card
// with everyone registered, alphabetical, 20 at a time. The Creator and Organizer of the Cubemeet
// carry a tag. A row opens the person's profile. A Concluded Cubemeet lists its participants too.
export function ParticipantsScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const rights = useRemovalRights(cubemeetId);
  // The person whose removal the dialog asks about, and how the removal is going.
  const [target, setTarget] = useState<Participant | null>(null);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  const [failedText, setFailedText] = useState<string | undefined>(undefined);
  // The person the removal sheet is about. It stays set while the sheet slides away.
  const [sheetPerson, setSheetPerson] = useState<Participant | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  // iOS cannot open the dialog while the sheet is still closing, so it waits here.
  const afterSheet = useRef<Participant | null>(null);

  const search = query.trim();
  const { view, items, hasMore, stale, moreState, total, loadMore, retry } = useParticipants(
    cubemeetId,
    search,
  );

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet", params: { id: cubemeetId } });
  }

  // The creator and organizers remove plain participants; only the creator removes an organizer;
  // nobody removes the creator or themselves. The database checks again.
  function canRemove(person: Participant): boolean {
    if (!rights.canManage || person.id === rights.myId || person.role === "creator") return false;
    return person.role === "participant" || rights.isCreator;
  }

  function openDialog(person: Participant) {
    setPhase("ready");
    setFailedText(undefined);
    setTarget(person);
  }

  function closeDialog() {
    setTarget(null);
    setPhase("ready");
    setFailedText(undefined);
  }

  // A removal that succeeds closes the dialog and reads the first page again (so the count
  // follows). A failure keeps the dialog open with the reason; an out-of-date page also reads the
  // rights and the list again.
  function confirmRemove() {
    if (target === null || phase === "working") return;
    setPhase("working");
    void removeParticipant(cubemeetId, target.id).then((result) => {
      if (result.ok) {
        closeDialog();
        retry();
        return;
      }
      setFailedText(result.message);
      setPhase("error");
      if (result.stale) {
        rights.reload();
        retry();
      }
    });
  }

  function openRemoval(person: Participant) {
    if (person.events.length === 0) {
      openDialog(person);
      return;
    }
    setSheetPerson(person);
    setSheetKey((value) => value + 1);
    setSheetOpen(true);
  }

  // The sheet closes before the dialog opens, so two modals are never open together.
  function removeFromSheet() {
    if (sheetPerson === null) return;
    setSheetOpen(false);
    if (Platform.OS === "ios") afterSheet.current = sheetPerson;
    else openDialog(sheetPerson);
  }

  function sheetDismissed() {
    const person = afterSheet.current;
    afterSheet.current = null;
    if (person) openDialog(person);
  }

  // The sheet stays open while the person has other events; removing the last one closes it.
  function removeEvent(code: string): Promise<string | null> {
    if (sheetPerson === null) return Promise.resolve(null);
    const person = sheetPerson;
    return removeParticipantEvent(cubemeetId, person.id, code).then((result) => {
      if (!result.ok) {
        if (result.stale) {
          rights.reload();
          retry();
        }
        return result.message;
      }
      const left = person.events.filter((event) => event.code !== code);
      setSheetPerson({ ...person, events: left });
      if (left.length === 0) setSheetOpen(false);
      retry();
      return null;
    });
  }

  function rowRight(person: Participant): ReactNode {
    const tag = roleTag(person.role);
    if (!canRemove(person)) return tag;
    return (
      <View className="flex-row items-center gap-2">
        {tag}
        <RemoveButton name={person.name} onPress={() => openRemoval(person)} />
      </View>
    );
  }

  const title = total === null ? "Participants" : "Participants (" + total + ")";

  let body: ReactNode;
  if (view === "loading") {
    body = <ListSkeleton />;
  } else if (view === "error") {
    body = (
      <StateBlock
        icon="cloud-offline-outline"
        title="Couldn't load participants"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </StateBlock>
    );
  } else if (items.length === 0) {
    body =
      search !== "" ? (
        <StateBlock icon="search-outline" title="No matches" line={NO_MATCH_LINE} />
      ) : (
        <StateBlock
          icon="people-outline"
          title="No participants yet"
          line="People who register show up here."
        />
      );
  } else {
    body = (
      <View>
        <View
          accessibilityLiveRegion="polite"
          style={[CARD_SHADOW, { opacity: stale ? 0.5 : 1 }]}
          className="overflow-hidden rounded-2xl bg-card"
        >
          {items.map((person, index) => (
            <PersonRow
              key={person.id}
              person={person}
              isFirst={index === 0}
              creator={person.role === "creator"}
              right={rowRight(person)}
              below={<EventIcons person={person} />}
              spokenExtra={
                person.events.length > 0
                  ? ", events: " + person.events.map((event) => event.name).join(", ")
                  : ""
              }
              onPress={
                person.username
                  ? () => router.push({ pathname: "/users/[id]", params: { id: person.id } })
                  : undefined
              }
            />
          ))}
        </View>
        {hasMore ? (
          <View className="mt-4 items-center">
            {moreState === "error" ? (
              <Text className="mb-2 text-center font-body text-base text-gray-600">
                Couldn&apos;t load more.
              </Text>
            ) : null}
            <View className="w-48">
              <Button
                label={moreState === "error" ? "Try again" : "Load more"}
                variant="tonal"
                loading={moreState === "loading"}
                onPress={loadMore}
              />
            </View>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title={title} onBack={goBack} showBell={false}>
        <View
          className="mt-4 h-[54px] flex-row items-center rounded-2xl bg-card pl-3"
          style={{ borderWidth: 3, borderColor: focused ? FOCUS_RING : "transparent" }}
        >
          <Ionicons name="search" size={22} color={PRIMARY} />
          <TextInput
            ref={inputRef}
            accessibilityLabel="Search participants"
            placeholder="Search participants"
            placeholderTextColor={PLACEHOLDER}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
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
              onPress={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="h-11 w-11 items-center justify-center"
            >
              <Ionicons name="close" size={22} color={INK} />
            </Pressable>
          ) : null}
        </View>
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
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>

      <ParticipantRemovalSheet
        key={sheetKey}
        visible={sheetOpen}
        name={sheetPerson?.name ?? ""}
        events={sheetPerson?.events ?? []}
        onClose={() => setSheetOpen(false)}
        onDismissed={sheetDismissed}
        onRemoveEvent={removeEvent}
        onRemoveFromCubemeet={removeFromSheet}
      />

      <RemoveParticipantDialog
        visible={target !== null}
        name={target?.name ?? ""}
        phase={phase}
        failedText={failedText}
        onCancel={closeDialog}
        onConfirm={confirmRemove}
      />
    </View>
  );
}
