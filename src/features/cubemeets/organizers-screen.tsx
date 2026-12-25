import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text } from "react-native";

import { MenuButton, ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PersonRow, PersonTag } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";

import { AddOrganizerSheet } from "./add-organizer-sheet";
import { currentUserId, fetchCubemeet, type CubemeetStatus } from "./cubemeets-api";
import { fetchOrganizers, removeOrganizer, type OrganizerPerson } from "./organizers-api";
import { OwnershipSection } from "./ownership-section";

type ViewState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "notfound" }
  | {
      kind: "ready";
      status: CubemeetStatus;
      creatorId: string;
      // The signed-in person, or null when the session cannot be read.
      userId: string | null;
      creator: OrganizerPerson;
      others: OrganizerPerson[];
    };

// Loads the Cubemeet, its organizers and the signed-in person together. A draft reads as not
// available here: drafts have no organizers screen.
async function loadView(cubemeetId: string): Promise<ViewState> {
  const [cubemeet, organizers, userId] = await Promise.all([
    fetchCubemeet(cubemeetId),
    fetchOrganizers(cubemeetId),
    currentUserId(),
  ]);
  if (!cubemeet.ok) return cubemeet.notFound ? { kind: "notfound" } : { kind: "error" };
  const record = cubemeet.cubemeet;
  if (record.status === "draft") return { kind: "notfound" };
  if (!organizers.ok) return { kind: "error" };

  const fallback: OrganizerPerson = record.creator
    ? {
        id: record.creator.id,
        name: record.creator.name,
        username: "",
        avatarPath: record.creator.avatarPath,
      }
    : { id: record.creatorId, name: "Deleted User", username: "", avatarPath: null };

  return {
    kind: "ready",
    status: record.status,
    creatorId: record.creatorId,
    userId,
    creator: organizers.items.find((person) => person.id === record.creatorId) ?? fallback,
    others: organizers.items.filter((person) => person.id !== record.creatorId),
  };
}

function openProfile(person: OrganizerPerson) {
  router.push({ pathname: "/users/[id]", params: { id: person.id } });
}

// Everyone who runs a Cubemeet, the creator first. Only the creator of an Upcoming or Ongoing one
// adds and removes organizers or offers ownership (PRD 5.3, 5.4); everyone else reads the list.
export function OrganizersScreen({ cubemeetId }: { cubemeetId: string }) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [adding, setAdding] = useState(false);
  const [menuFor, setMenuFor] = useState<OrganizerPerson | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const remove = useConfirmAction<OrganizerPerson>(
    (person) =>
      removeOrganizer(cubemeetId, person.id).then((result) => ({
        ok: result.ok,
        message: "Couldn\u2019t remove this organizer. Try again.",
      })),
    (person) =>
      setView((previous) =>
        previous.kind === "ready"
          ? { ...previous, others: previous.others.filter((item) => item.id !== person.id) }
          : previous,
      ),
  );

  useEffect(() => {
    let cancelled = false;
    loadView(cubemeetId)
      .catch((): ViewState => ({ kind: "error" }))
      .then((next) => {
        if (!cancelled) setView(next);
      });
    return () => {
      cancelled = true;
    };
  }, [cubemeetId, reloadKey]);

  const ready = view.kind === "ready" ? view : null;
  const isCreator = ready !== null && ready.userId !== null && ready.userId === ready.creatorId;
  const live = ready !== null && (ready.status === "upcoming" || ready.status === "ongoing");
  const canEdit = isCreator && live;

  function onRetry() {
    setView({ kind: "loading" });
    setReloadKey((key) => key + 1);
  }

  function onAdded(person: OrganizerPerson) {
    setView((previous) =>
      previous.kind === "ready" && !previous.others.some((item) => item.id === person.id)
        ? { ...previous, others: [...previous.others, person] }
        : previous,
    );
  }

  let body;
  if (view.kind === "loading") {
    body = <RowSkeleton label="Loading the organizers" />;
  } else if (view.kind === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load the organizers"} onRetry={onRetry} />;
  } else if (view.kind === "notfound") {
    body = <StateBlock icon="alert-circle" title={"This Cubemeet isn\u2019t available"} />;
  } else {
    body = (
      <>
        <Card>
          <PersonRow
            person={view.creator}
            isFirst
            spokenExtra=", creator"
            right={<PersonTag label="Creator" />}
            onPress={view.creator.username ? () => openProfile(view.creator) : undefined}
          />
          {view.others.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              isFirst={false}
              onPress={person.username ? () => openProfile(person) : undefined}
              right={
                canEdit ? (
                  <MenuButton
                    label={"More for " + person.name}
                    onPress={() => {
                      setMenuFor(person);
                      setMenuOpen(true);
                    }}
                  />
                ) : null
              }
            />
          ))}
        </Card>
        <Text className="mt-3 px-1 font-body text-sm leading-5 text-gray-600">
          {isCreator && !live
            ? "Organizers can\u2019t be changed after this Cubemeet is concluded."
            : "Organizers help manage this Cubemeet. Only the creator can add or remove them."}
        </Text>
        {canEdit ? <OwnershipSection cubemeetId={cubemeetId} /> : null}
      </>
    );
  }

  return (
    <Screen
      title="Organizers"
      onBack={() => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } })}
      footer={
        canEdit ? (
          <Button label="Add an organizer" icon="add" onPress={() => setAdding(true)} />
        ) : null
      }
    >
      {body}

      {adding && canEdit && ready?.userId ? (
        <AddOrganizerSheet
          cubemeetId={cubemeetId}
          myId={ready.userId}
          creatorId={ready.creatorId}
          organizerIds={ready.others.map((person) => person.id)}
          onClose={() => setAdding(false)}
          onAdd={onAdded}
        />
      ) : null}
      <ActionMenu
        visible={menuOpen}
        title={menuFor?.name ?? ""}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: "Remove as organizer",
            icon: "person-remove",
            danger: true,
            onPress: () => menuFor && remove.ask(menuFor),
          },
        ]}
      />
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + (remove.target?.name ?? "") + " as an organizer?"}
        message="They will no longer be an organizer for this Cubemeet."
        confirmLabel="Remove"
      />
    </Screen>
  );
}
