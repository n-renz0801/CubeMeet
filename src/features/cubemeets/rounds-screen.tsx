import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { StateBlock } from "@/features/friends/friends-screen";

import { AddRoundSheet } from "./add-round-sheet";
import { PillButton } from "./cubemeet-parts";
import { EditRoundSheet } from "./edit-round-sheet";
import { EventStatusDialog, type EventStatusKind } from "./event-status-dialog";
import { setEventEnded } from "./events-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { PodiumCard } from "./podium-card";
import { RemoveRoundDialog } from "./remove-round-dialog";
import { formatName, removeRound, type Round } from "./rounds-api";
import { StatusChip } from "./rounds-parts";
import { useRemovalRights } from "./use-removal-rights";
import { useRounds } from "./use-rounds";

// Plain color strings (icons and styles need them): the `primary` and `error` tokens, the muted
// chevron gray, the skeleton color and the note text of the Cubemeet page.
const ERROR = "#C62828";
const QUIET_TEXT = "#475066";
const BONE = "#DDE5F7";
const NOTE_TEXT = "#2B3566";
const CONCLUDED_NOTE = "This Cubemeet is concluded and can\u2019t be changed.";

// The remove button at the right edge of the LAST round: a 44 px pale red circle with a filled
// icon (the shape of the remove buttons on the Events and Participants screens).
function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Remove " + label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-error/10 active:bg-error/20"
    >
      <Ionicons name="trash" size={20} color={ERROR} />
    </Pressable>
  );
}

function RoundRow({
  round,
  isFirst,
  canChange,
  isLast,
  onOpen,
  onEdit,
  onRemove,
}: {
  round: Round;
  isFirst: boolean;
  canChange: boolean;
  isLast: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const label = "Round " + round.number;
  const info = (
    <>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10"
      >
        <Text className="font-heading-extrabold text-lg text-primary">{round.number}</Text>
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {label}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {formatName(round.format)}
        </Text>
        <View className="mt-1 self-start">
          <StatusChip status={round.status} />
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
    </>
  );
  const spoken = label + ", " + formatName(round.format) + ", " + round.status;
  return (
    <View
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken + ". Opens results."}
        onPress={onOpen}
        className="min-h-11 flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        {info}
      </Pressable>
      {canChange ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Edit " + label.toLowerCase()}
          onPress={onEdit}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
        >
          <Ionicons name="pencil" size={20} color="#2457F5" />
        </Pressable>
      ) : null}
      {canChange && isLast ? <RemoveButton label={label.toLowerCase()} onPress={onRemove} /> : null}
    </View>
  );
}

function ListSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading the rounds"
      accessibilityState={{ busy: true }}
      style={CARD_SHADOW}
      className="overflow-hidden rounded-2xl bg-card"
    >
      {[0, 1].map((row) => (
        <View
          key={row}
          className={
            "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
            (row === 0 ? "" : " border-t border-ink/[0.08]")
          }
        >
          <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: BONE }} />
          <View className="flex-1 gap-2">
            <View style={{ width: "40%", height: 14, borderRadius: 8, backgroundColor: BONE }} />
            <View style={{ width: "30%", height: 12, borderRadius: 8, backgroundColor: BONE }} />
          </View>
        </View>
      ))}
    </View>
  );
}

// The Rounds screen of one event (Phase 7 slice 7b, route `/cubemeet-rounds?id=&event=`): gradient
// header "<event> rounds (n)", then one card with the rounds in number order, each with its format
// and a status chip. The creator and organizers of an Upcoming or Ongoing Cubemeet can tap a round
// to edit its status and format, remove the LAST round (owner decision), and add a round with the
// pill under the card; everyone else sees a plain list; a Concluded Cubemeet shows a quiet note.
// The rights come from the same read as the Events screen; the database decides again when a
// change is sent.
export function RoundsScreen({ cubemeetId, eventCode }: { cubemeetId: string; eventCode: string }) {
  const insets = useSafeAreaInsets();
  const rights = useRemovalRights(cubemeetId);
  const { view, rounds, eventName, missing, concluded, ended, retry } = useRounds(
    cubemeetId,
    eventCode,
  );
  // The End or Reopen dialog: which one (kept while it fades out), whether it shows, and how the
  // change is going.
  const [statusKind, setStatusKind] = useState<EventStatusKind>("end");
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusPhase, setStatusPhase] = useState<ManagePhase>("ready");
  const [statusError, setStatusError] = useState<string | undefined>(undefined);
  const [addOpen, setAddOpen] = useState(false);
  // The round being edited (the Edit sheet is mounted only then).
  const [editing, setEditing] = useState<Round | null>(null);
  // The round whose removal the dialog asks about, and how the removal is going.
  const [target, setTarget] = useState<Round | null>(null);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  const [failedText, setFailedText] = useState<string | undefined>(undefined);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
  }

  const canManage = rights.canManage && !concluded && !missing;
  // The rounds of an ended event are locked until it is reopened.
  const canChange = canManage && !ended;
  const allCompleted = rounds.every((round) => round.status === "completed");

  function openStatusDialog(kind: EventStatusKind) {
    setStatusKind(kind);
    setStatusPhase("ready");
    setStatusError(undefined);
    setStatusOpen(true);
  }

  function confirmStatus() {
    if (statusPhase === "working") return;
    setStatusPhase("working");
    void setEventEnded(cubemeetId, eventCode, statusKind === "end").then((result) => {
      if (result.ok) {
        setStatusOpen(false);
        setStatusPhase("ready");
        retry();
        return;
      }
      setStatusError(result.message);
      setStatusPhase("error");
      if (result.stale) reloadAll();
    });
  }

  function openDialog(round: Round) {
    setPhase("ready");
    setFailedText(undefined);
    setTarget(round);
  }

  function closeDialog() {
    setTarget(null);
    setPhase("ready");
    setFailedText(undefined);
  }

  // A removal that succeeds closes the dialog and reads the list again (so the count follows). A
  // failure keeps the dialog open with the reason; an out-of-date page also reads the rights and
  // the list again.
  function confirmRemove() {
    if (target === null || phase === "working") return;
    setPhase("working");
    void removeRound(target.id).then((result) => {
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

  function reloadAll() {
    rights.reload();
    retry();
  }

  const title =
    view === "ready" && eventName !== "" ? eventName + " rounds (" + rounds.length + ")" : "Rounds";

  let body: ReactNode;
  if (view === "loading") {
    body = <ListSkeleton />;
  } else if (view === "error") {
    body = (
      <StateBlock
        icon="cloud-offline-outline"
        title="Couldn't load rounds"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </StateBlock>
    );
  } else if (missing) {
    body = (
      <StateBlock
        icon="cube-outline"
        title="This event was removed"
        line="It isn't on this Cubemeet any more."
      />
    );
  } else {
    body = (
      <View>
        {concluded ? (
          <View accessible className="mb-4 flex-row items-center gap-2 px-1">
            <Ionicons name="checkmark-circle-outline" size={18} color={NOTE_TEXT} />
            <Text className="flex-1 font-body text-sm" style={{ color: NOTE_TEXT }}>
              {CONCLUDED_NOTE}
            </Text>
          </View>
        ) : null}
        {ended ? (
          <View accessible className="mb-4 flex-row items-center gap-2 px-1">
            <Ionicons name="flag-outline" size={18} color={NOTE_TEXT} />
            <Text className="flex-1 font-body text-sm" style={{ color: NOTE_TEXT }}>
              This event has ended.
            </Text>
          </View>
        ) : null}
        {ended && rounds.length > 0 ? (
          <PodiumCard
            key={rounds[rounds.length - 1].id}
            roundId={rounds[rounds.length - 1].id}
            onOpenRound={() =>
              router.push({
                pathname: "/cubemeet-round",
                params: { id: cubemeetId, round: rounds[rounds.length - 1].id },
              })
            }
          />
        ) : null}
        {rounds.length === 0 ? (
          <StateBlock
            icon="layers-outline"
            title="No rounds yet"
            line={
              canChange
                ? "Add the first round of this event."
                : "The organizers haven't added rounds yet."
            }
          />
        ) : (
          <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
            {rounds.map((round, index) => (
              <RoundRow
                key={round.id}
                round={round}
                isFirst={index === 0}
                canChange={canChange}
                isLast={index === rounds.length - 1}
                onOpen={() =>
                  router.push({
                    pathname: "/cubemeet-round",
                    params: { id: cubemeetId, round: round.id },
                  })
                }
                onEdit={() => setEditing(round)}
                onRemove={() => openDialog(round)}
              />
            ))}
          </View>
        )}
        {canChange ? (
          <View className="mt-4">
            <PillButton
              label="Add round"
              icon="add"
              variant="primary"
              onPress={() => setAddOpen(true)}
            />
          </View>
        ) : null}
        {canChange && rounds.length > 0 ? (
          <View className="mt-3 gap-2">
            <PillButton
              label="End event"
              icon="flag"
              variant="tonal"
              disabled={!allCompleted}
              onPress={() => openStatusDialog("end")}
            />
            {allCompleted ? null : (
              <Text className="text-center font-body text-sm text-gray-600">
                Complete every round to end this event.
              </Text>
            )}
          </View>
        ) : null}
        {canManage && ended ? (
          <View className="mt-4">
            <PillButton
              label="Reopen event"
              icon="lock-open"
              variant="primary"
              onPress={() => openStatusDialog("reopen")}
            />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title={title} onBack={goBack} showBell={false} />

      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>

      <AddRoundSheet
        visible={addOpen}
        cubemeetId={cubemeetId}
        eventCode={eventCode}
        nextNumber={rounds.length + 1}
        onClose={() => setAddOpen(false)}
        onAdded={retry}
        onStale={reloadAll}
      />
      {editing !== null ? (
        <EditRoundSheet
          key={editing.id}
          round={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            retry();
          }}
          onReload={reloadAll}
        />
      ) : null}
      <EventStatusDialog
        visible={statusOpen}
        kind={statusKind}
        name={eventName}
        phase={statusPhase}
        failedText={statusError}
        onCancel={() => setStatusOpen(false)}
        onConfirm={confirmStatus}
      />
      <RemoveRoundDialog
        visible={target !== null}
        number={target?.number ?? 0}
        phase={phase}
        failedText={failedText}
        onCancel={closeDialog}
        onConfirm={confirmRemove}
      />
    </View>
  );
}
