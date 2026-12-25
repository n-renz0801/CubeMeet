import { router } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { Platform, View } from "react-native";

import { MenuButton } from "@/components/ui/action-menu";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { LoadMore } from "@/components/ui/load-more";
import { PersonRow, PersonTag } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { EventIcon } from "./event-icon";
import { ParticipantRemovalSheet } from "./participant-removal-sheet";
import type { Participant } from "./participants-api";
import { removeParticipant, removeParticipantEvent } from "./remove-participant-api";
import { useParticipants } from "./use-participants";
import { useRemovalRights } from "./use-removal-rights";

const REMOVE_BODY =
  "Their registrations, round assignments and solves will be permanently deleted. They can register again while registration is open, but nothing is restored.";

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

function spokenExtraOf(person: Participant): string {
  const role = person.role === "participant" ? "" : ", " + person.role;
  const events =
    person.events.length > 0
      ? ", events: " + person.events.map((event) => event.name).join(", ")
      : "";
  return role + events;
}

// Everyone registered, alphabetical, 20 at a time. A row opens the profile; the people who may
// remove someone get a "..." on that row. A Concluded Cubemeet lists its participants too.
export function ParticipantsScreen({ cubemeetId }: { cubemeetId: string }) {
  const [query, setQuery] = useState("");
  const rights = useRemovalRights(cubemeetId);
  const search = query.trim();
  const list = useParticipants(cubemeetId, search);
  const { view, items, hasMore, stale, moreState, total, loadMore, retry } = list;
  const pull = usePullRefresh(() => {
    rights.reload();
    return list.refresh();
  });
  // The person the sheet is about. It stays set while the sheet slides away.
  const [sheetPerson, setSheetPerson] = useState<Participant | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  // iOS cannot open the dialog while the sheet is still closing, so it waits here.
  const afterSheet = useRef<Participant | null>(null);

  // A failure keeps the dialog open with the reason; an out-of-date page also reads the rights and
  // the list again.
  const remove = useConfirmAction<Participant>(
    (person) =>
      removeParticipant(cubemeetId, person.id).then((result) => {
        if (!result.ok && result.stale) reloadAll();
        return result;
      }),
    () => retry(),
  );

  function reloadAll() {
    rights.reload();
    retry();
  }

  // The creator and organizers remove plain participants; only the creator removes an organizer;
  // nobody removes the creator or themselves. The database checks again.
  function canRemove(person: Participant): boolean {
    if (!rights.canManage || person.id === rights.myId || person.role === "creator") return false;
    return person.role === "participant" || rights.isCreator;
  }

  function openSheet(person: Participant) {
    setSheetPerson(person);
    setSheetKey((value) => value + 1);
    setSheetOpen(true);
  }

  // The sheet closes before the dialog opens, so two modals are never open together.
  function removeFromSheet() {
    if (sheetPerson === null) return;
    setSheetOpen(false);
    if (Platform.OS === "ios") afterSheet.current = sheetPerson;
    else remove.ask(sheetPerson);
  }

  function sheetDismissed() {
    const person = afterSheet.current;
    afterSheet.current = null;
    if (person) remove.ask(person);
  }

  function removeEvent(code: string): Promise<string | null> {
    if (sheetPerson === null) return Promise.resolve(null);
    const person = sheetPerson;
    return removeParticipantEvent(cubemeetId, person.id, code).then((result) => {
      if (!result.ok) {
        if (result.stale) reloadAll();
        return result.message;
      }
      setSheetPerson({ ...person, events: person.events.filter((event) => event.code !== code) });
      retry();
      return null;
    });
  }

  function rowRight(person: Participant): ReactNode {
    const tag =
      person.role === "participant" ? null : (
        <PersonTag label={person.role === "creator" ? "Creator" : "Organizer"} />
      );
    if (!canRemove(person)) return tag;
    return (
      <View className="flex-row items-center gap-1">
        {tag}
        <MenuButton label={"More for " + person.name} onPress={() => openSheet(person)} />
      </View>
    );
  }

  let body: ReactNode;
  if (view === "loading") {
    body = <RowSkeleton label="Loading the participants" rows={4} />;
  } else if (view === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load participants"} onRetry={retry} />;
  } else if (items.length === 0) {
    body =
      search !== "" ? (
        <StateBlock
          icon="search"
          title="No matches"
          line="Check the spelling or try part of the name."
        />
      ) : (
        <StateBlock
          icon="people"
          title="No participants yet"
          line="People who register show up here."
        />
      );
  } else {
    body = (
      <View>
        <View accessibilityLiveRegion="polite" style={{ opacity: stale ? 0.5 : 1 }}>
          <Card>
            {items.map((person, index) => (
              <PersonRow
                key={person.id}
                person={person}
                isFirst={index === 0}
                spokenExtra={spokenExtraOf(person)}
                right={rowRight(person)}
                below={<EventIcons person={person} />}
                onPress={
                  person.username
                    ? () => router.push({ pathname: "/users/[id]", params: { id: person.id } })
                    : undefined
                }
              />
            ))}
          </Card>
        </View>
        {hasMore ? <LoadMore state={moreState} onPress={loadMore} /> : null}
      </View>
    );
  }

  return (
    <Screen
      title={total === null ? "Participants" : "Participants (" + total + ")"}
      onBack={() => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } })}
      outOfDate={list.outOfDate}
      {...pull}
    >
      <View className="mb-4">
        <SearchField value={query} onChangeText={setQuery} placeholder="Search participants" />
      </View>
      {body}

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
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + (remove.target?.name ?? "") + "?"}
        message={REMOVE_BODY}
        confirmLabel="Remove"
      />
    </Screen>
  );
}
