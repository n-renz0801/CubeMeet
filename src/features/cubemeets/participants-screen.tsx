import { router } from "expo-router";
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import { Platform, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { LoadMore } from "@/components/ui/load-more";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, NoMatches, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { ParticipantRemovalSheet } from "./participant-removal-sheet";
import type { Participant } from "./participants-api";
import { removeParticipant } from "./remove-participant-api";
import { useParticipants } from "./use-participants";
import { useRemovalRights } from "./use-removal-rights";

const ROLES = { creator: "Creator", organizer: "Organizer", participant: undefined };

type Removal = { person: Participant; lost: string | null };

// Everyone who joined, alphabetical, 20 at a time. A row opens the profile; the people who may take
// someone out get three dots on that row. A finished Cubemeet lists its people too.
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
  const afterSheet = useRef<Removal | null>(null);

  // A failure keeps the dialog open with the reason; an out-of-date page also reads the rights and
  // the list again.
  const remove = useConfirmAction<Removal>(
    ({ person }) =>
      removeParticipant(cubemeetId, person.id).then((result) => {
        if (!result.ok && result.stale) reloadAll();
        return result;
      }),
    () => void list.refresh(),
  );

  function reloadAll() {
    rights.reload();
    void list.refresh();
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
  function removeFromSheet(lost: string | null) {
    if (sheetPerson === null) return;
    const removal = { person: sheetPerson, lost };
    setSheetOpen(false);
    if (Platform.OS === "ios") afterSheet.current = removal;
    else remove.ask(removal);
  }

  function sheetDismissed() {
    const removal = afterSheet.current;
    afterSheet.current = null;
    if (removal) remove.ask(removal);
  }

  function row(person: Participant, index: number): ReactElement {
    return (
      <View className="px-5" style={{ opacity: stale ? 0.5 : 1 }}>
        <ListRow
          title={person.name}
          detail={person.events.map((event) => event.name).join(", ") || "No events"}
          picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
          value={ROLES[person.role]}
          last={index === items.length - 1}
          right={
            canRemove(person) ? (
              <RoundButton
                icon="more"
                size={44}
                label={"Events of " + person.name}
                onPress={() => openSheet(person)}
              />
            ) : undefined
          }
          arrow={false}
          onPress={
            person.username
              ? () => router.push({ pathname: "/users/[id]", params: { id: person.id } })
              : undefined
          }
        />
      </View>
    );
  }

  let body: ReactNode;
  if (view === "loading") {
    body = <LoadingRows label="Loading the people" />;
  } else if (view === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load the people"} onRetry={retry} />;
  } else if (items.length === 0) {
    body =
      search !== "" ? (
        <NoMatches />
      ) : (
        <StateBlock art="first" title="Nobody yet" line="People who join show up here." />
      );
  }

  return (
    <Page
      toolbar={
        <Toolbar
          title="People"
          onBack={() => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } })}
        />
      }
      outOfDate={list.outOfDate}
      {...pull}
      list={
        view === "ready" && items.length > 0
          ? {
              items,
              keyOf: (person) => person.id,
              row,
              end: hasMore ? <LoadMore state={moreState} onPress={loadMore} /> : null,
            }
          : undefined
      }
    >
      <View className="mb-2.5">
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={
            total === null || total < 2 ? "Search people" : "Search " + total + " people"
          }
        />
      </View>
      {body}

      {sheetPerson !== null ? (
        <ParticipantRemovalSheet
          key={sheetKey}
          cubemeetId={cubemeetId}
          visible={sheetOpen}
          person={sheetPerson}
          onClose={() => setSheetOpen(false)}
          onDismissed={sheetDismissed}
          onChanged={reloadAll}
          onRemove={removeFromSheet}
        />
      ) : null}
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + (remove.target?.person.name ?? "") + "?"}
        message={remove.target?.lost ?? undefined}
        confirmLabel="Remove"
      />
    </Page>
  );
}
