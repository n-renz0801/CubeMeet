import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import { AddOrganizerSheet } from "./add-organizer-sheet";
import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { CreatorTag, PersonRow } from "./organizer-parts";
import {
  SAMPLE_CREATOR,
  SAMPLE_LONG_NAME_ORGANIZERS,
  SAMPLE_ORGANIZERS,
  type OrganizerPerson,
} from "./organizers-sample-data";
import { RemoveOrganizerDialog } from "./remove-organizer-dialog";

// Plain color strings (icons and styles need them).
const INK = "#151A24";
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const QUIET_FILL = "#E9EEFB";
const QUIET_TEXT = "#475066";
const BONE = "#DDE5F7";
const SHELL_DELAY_MS = 900;

// SHELL switches (session 61), one per frame of the picture. Keep "creator" when done.
// creator: Upcoming or Ongoing, the person is the creator (Add and remove controls).
// visitor: an organizer or a visitor (no controls; one very long name).
// concluded: the creator of a Concluded Cubemeet (read-only, with a quiet note).
// empty: the creator and no organizers yet. loading and error: the other two states.
type OrganizersShellState = "creator" | "visitor" | "concluded" | "empty" | "loading" | "error";
const ORGANIZERS_SHELL_STATE = "creator" as OrganizersShellState;
// What Confirm in the remove dialog does in the shell: "ok" removes the row, "error" shows the
// failed state. Keep "ok".
const REMOVE_SHELL_RESULT = "ok" as "ok" | "error";

function initialOrganizers(state: OrganizersShellState): OrganizerPerson[] {
  if (state === "empty") return [];
  if (state === "visitor") return SAMPLE_LONG_NAME_ORGANIZERS;
  return SAMPLE_ORGANIZERS;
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

// Screen 15 of Phase 5: Organizers (picture made with another AI, session 61; route
// `/cubemeet-organizers?id=`). Shell with sample data and NO database. Gradient header like the
// Friends screen, a quiet intro line, one card with the creator first (Creator tag, never
// removable) and then the organizers. The creator of an Upcoming or Ongoing Cubemeet also sees a
// remove button on each organizer row and an "Add an organizer" pill; nobody can change
// organizers after conclusion (PRD 5.3), so a Concluded page shows a quiet note instead.
export function OrganizersScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const state = ORGANIZERS_SHELL_STATE;
  const canEdit = state === "creator" || state === "empty";
  const concluded = state === "concluded";

  const [organizers, setOrganizers] = useState<OrganizerPerson[]>(() => initialOrganizers(state));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<OrganizerPerson | null>(null);
  const [removePhase, setRemovePhase] = useState<ManagePhase>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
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
    else router.replace("/(tabs)/cubemeets");
  }

  // Profiles open by id once real ids exist.
  function onOpenProfile(person: OrganizerPerson) {
    Alert.alert(person.name, "Opening the profile is not built yet.");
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
    if (!target) return;
    setRemovePhase("working");
    timer.current = setTimeout(() => {
      if (REMOVE_SHELL_RESULT === "error") {
        setRemovePhase("error");
        return;
      }
      setOrganizers((previous) => previous.filter((person) => person.id !== target.id));
      setRemoveTarget(null);
      setRemovePhase("ready");
    }, SHELL_DELAY_MS);
  }

  function onAdded(person: OrganizerPerson) {
    setOrganizers((previous) =>
      previous.some((item) => item.id === person.id) ? previous : [...previous, person],
    );
  }

  function onRetry() {
    Alert.alert("Try again", "Loading the organizers is not built yet.");
  }

  let body;
  if (state === "loading") {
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
  } else if (state === "error") {
    body = (
      <View
        accessibilityRole="alert"
        className="items-center px-4 py-6"
        style={{ backgroundColor: ERROR_FILL, borderRadius: 16, borderCurve: "continuous" }}
      >
        <Ionicons name="alert-circle-outline" size={36} color={ERROR} />
        <Text className="mt-2 text-center font-body-medium text-base" style={{ color: ERROR }}>
          {"Couldn\u2019t load the organizers. Try again."}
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
          Organizers help manage this Cubemeet. Only the creator can add or remove them.
        </Text>

        <View style={CARD_SHADOW} className="mt-4 overflow-hidden rounded-2xl bg-card">
          <PersonRow
            person={SAMPLE_CREATOR}
            isFirst
            creator
            right={<CreatorTag />}
            onPress={() => onOpenProfile(SAMPLE_CREATOR)}
          />
          {organizers.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              isFirst={false}
              onPress={() => onOpenProfile(person)}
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

        {canEdit && organizers.length === 0 ? (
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
        visible={sheetOpen}
        creatorId={SAMPLE_CREATOR.id}
        organizerIds={organizers.map((person) => person.id)}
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
