import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import { AddOrganizerSheet } from "./add-organizer-sheet";
import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import { currentUserId, fetchCubemeet, type CubemeetStatus } from "./cubemeets-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { CreatorTag, PersonRow } from "./organizer-parts";
import { fetchOrganizers, removeOrganizer, type OrganizerPerson } from "./organizers-api";
import { OwnershipSection } from "./ownership-section";
import { RemoveOrganizerDialog } from "./remove-organizer-dialog";

// Plain color strings (icons and styles need them).
const INK = "#151A24";
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const QUIET_FILL = "#E9EEFB";
const QUIET_TEXT = "#475066";
const BONE = "#DDE5F7";

const LOAD_FAILED_TEXT = "Couldn\u2019t load the organizers. Try again.";
const NOT_AVAILABLE_TEXT = "This Cubemeet isn\u2019t available.";

type View_ =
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
async function loadView(cubemeetId: string): Promise<View_> {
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

function Bone({
  width,
  height,
  radius = 8,
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
}) {
  return <View style={{ width, height, borderRadius: radius, backgroundColor: BONE }} />;
}

function ErrorBody({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View
      accessibilityRole="alert"
      className="items-center px-4 py-6"
      style={{ backgroundColor: ERROR_FILL, borderRadius: 16, borderCurve: "continuous" }}
    >
      <Ionicons name="alert-circle-outline" size={36} color={ERROR} />
      <Text className="mt-2 text-center font-body-medium text-base" style={{ color: ERROR }}>
        {message}
      </Text>
      {onRetry ? (
        <View className="mt-4 self-stretch">
          <PillButton label="Try again" onPress={onRetry} variant="primary" icon="refresh" />
        </View>
      ) : null}
    </View>
  );
}

// Screen 15 of Phase 5: Organizers (route `/cubemeet-organizers?id=`), connected to the database.
// Gradient header like the Friends screen, a quiet intro line, one card with the creator first
// (Creator tag, never removable) and then the organizers. The creator of an Upcoming or Ongoing
// Cubemeet also sees a remove button on each organizer row and an "Add an organizer" pill; nobody
// can change organizers after conclusion (PRD 5.3), so the creator of a Concluded Cubemeet sees a
// quiet note instead. Organizers and visitors only read the list.
export function OrganizersScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<View_>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<OrganizerPerson | null>(null);
  const [removePhase, setRemovePhase] = useState<ManagePhase>("ready");

  useEffect(() => {
    let cancelled = false;
    loadView(cubemeetId)
      .catch((): View_ => ({ kind: "error" }))
      .then((next) => {
        if (!cancelled) setView(next);
      });
    return () => {
      cancelled = true;
    };
  }, [cubemeetId, reloadKey]);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  const ready = view.kind === "ready" ? view : null;
  const isCreator = ready !== null && ready.userId !== null && ready.userId === ready.creatorId;
  const live = ready !== null && (ready.status === "upcoming" || ready.status === "ongoing");
  const canEdit = isCreator && live;
  const concluded = isCreator && ready !== null && ready.status === "concluded";

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/cubemeets");
  }

  function onOpenProfile(person: OrganizerPerson) {
    router.push({ pathname: "/users/[id]", params: { id: person.id } });
  }

  function onRetry() {
    setView({ kind: "loading" });
    setReloadKey((key) => key + 1);
  }

  function openRemove(person: OrganizerPerson) {
    setRemovePhase("ready");
    setRemoveTarget(person);
  }

  function closeRemove() {
    setRemoveTarget(null);
    setRemovePhase("ready");
  }

  function confirmRemove() {
    const target = removeTarget;
    if (!target || removePhase === "working") return;
    setRemovePhase("working");
    removeOrganizer(cubemeetId, target.id).then((result) => {
      if (!result.ok) {
        setRemovePhase("error");
        return;
      }
      setView((previous) =>
        previous.kind === "ready"
          ? { ...previous, others: previous.others.filter((person) => person.id !== target.id) }
          : previous,
      );
      setRemoveTarget(null);
      setRemovePhase("ready");
    });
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
    body = (
      <View
        accessible
        accessibilityLabel="Loading the organizers"
        accessibilityState={{ busy: true }}
        style={CARD_SHADOW}
        className="overflow-hidden rounded-2xl bg-card"
      >
        {[0, 1, 2].map((row) => (
          <View
            key={row}
            className={
              "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
              (row === 0 ? "" : " border-t border-ink/[0.08]")
            }
          >
            <Bone width={44} height={44} radius={13} />
            <View className="flex-1 gap-2">
              <Bone width="55%" height={14} />
              <Bone width="35%" height={12} />
            </View>
          </View>
        ))}
      </View>
    );
  } else if (view.kind === "error") {
    body = <ErrorBody message={LOAD_FAILED_TEXT} onRetry={onRetry} />;
  } else if (view.kind === "notfound") {
    body = <ErrorBody message={NOT_AVAILABLE_TEXT} />;
  } else {
    body = (
      <>
        <Text className="px-1 font-body text-base leading-6 text-gray-600">
          Organizers help manage this Cubemeet. Only the creator can add or remove them.
        </Text>

        <View style={CARD_SHADOW} className="mt-4 overflow-hidden rounded-2xl bg-card">
          <PersonRow
            person={view.creator}
            isFirst
            creator
            right={<CreatorTag />}
            onPress={view.creator.username ? () => onOpenProfile(view.creator) : undefined}
          />
          {view.others.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              isFirst={false}
              onPress={person.username ? () => onOpenProfile(person) : undefined}
              right={
                canEdit ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Remove " + person.name + " as an organizer"}
                    onPress={() => openRemove(person)}
                    className="h-11 w-11 items-center justify-center rounded-full bg-ink/[0.06] active:bg-ink/[0.12]"
                  >
                    <Ionicons name="remove" size={22} color={INK} />
                  </Pressable>
                ) : null
              }
            />
          ))}
        </View>

        {canEdit && view.others.length === 0 ? (
          <Text className="mt-3 px-1 font-body text-sm text-gray-600">
            No organizers yet. Add the first one below.
          </Text>
        ) : null}

        {canEdit ? (
          <View className="mt-4">
            <PillButton
              label="Add an organizer"
              icon="add"
              variant="primary"
              onPress={() => setSheetOpen(true)}
            />
          </View>
        ) : null}

        {canEdit ? <OwnershipSection cubemeetId={cubemeetId} /> : null}

        {concluded ? (
          <View
            accessible
            className="mt-4 flex-row items-center gap-3 px-4 py-3"
            style={{ backgroundColor: QUIET_FILL, borderRadius: 16, borderCurve: "continuous" }}
          >
            <Ionicons name="information-circle-outline" size={22} color={QUIET_TEXT} />
            <Text className="flex-1 font-body text-sm leading-5" style={{ color: QUIET_TEXT }}>
              {"Organizers can\u2019t be changed after this Cubemeet is concluded."}
            </Text>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader title="Organizers" onBack={goBack} solidBack showBell={false} />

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

      <AddOrganizerSheet
        visible={sheetOpen && canEdit}
        cubemeetId={cubemeetId}
        creatorId={ready ? ready.creatorId : ""}
        organizerIds={ready ? ready.others.map((person) => person.id) : []}
        onClose={() => setSheetOpen(false)}
        onAdd={onAdded}
      />
      <RemoveOrganizerDialog
        visible={removeTarget !== null}
        name={removeTarget?.name ?? ""}
        phase={removePhase}
        onCancel={closeRemove}
        onConfirm={confirmRemove}
      />
    </View>
  );
}
