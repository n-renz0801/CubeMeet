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

import { AddEventsSheet } from "./add-events-sheet";
import { PillButton } from "./cubemeet-parts";
import { removeEvent, type CubemeetEvent } from "./events-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { RemoveEventDialog } from "./remove-event-dialog";
import { useEvents } from "./use-events";
import { useRemovalRights } from "./use-removal-rights";

// Plain color strings (icons and styles need them): the `primary` and `error` tokens, the skeleton
// color and the note text of the Cubemeet page.
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const BONE = "#DDE5F7";
const NOTE_TEXT = "#2B3566";
const CONCLUDED_NOTE = "This Cubemeet is concluded and can\u2019t be changed.";

// The remove button at the right edge of a row: a 44 px pale red circle with a filled icon (the
// shape of the remove button on the Participants screen).
function RemoveButton({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Remove " + name + " from this Cubemeet"}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-error/10 active:bg-error/20"
    >
      <Ionicons name="trash" size={20} color={ERROR} />
    </Pressable>
  );
}

function EventRow({
  event,
  isFirst,
  onRemove,
}: {
  event: CubemeetEvent;
  isFirst: boolean;
  onRemove?: () => void;
}) {
  return (
    <View
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10"
      >
        <Ionicons name="cube" size={22} color={PRIMARY} />
      </View>
      <Text numberOfLines={2} className="flex-1 font-body-medium text-base text-ink">
        {event.name}
      </Text>
      {onRemove ? <RemoveButton name={event.name} onPress={onRemove} /> : null}
    </View>
  );
}

function ListSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading the events"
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
          <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: BONE }} />
          <View style={{ width: "45%", height: 14, borderRadius: 8, backgroundColor: BONE }} />
        </View>
      ))}
    </View>
  );
}

// The Events screen (Phase 7 slice 7a, route `/cubemeet-events?id=`): gradient header "Events (n)",
// then one card with the events in catalog order. The creator and organizers of an Upcoming or
// Ongoing Cubemeet see a remove button on each row and an "Add events" pill under the card;
// everyone else sees a plain list; a Concluded Cubemeet shows a quiet note. The rights come from
// the same read as the Participants screen; the database decides again when a change is sent.
export function EventsScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const rights = useRemovalRights(cubemeetId);
  const { view, items, concluded, retry } = useEvents(cubemeetId);
  const [sheetOpen, setSheetOpen] = useState(false);
  // The event whose removal the dialog asks about, and how the removal is going.
  const [target, setTarget] = useState<CubemeetEvent | null>(null);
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
    else router.replace({ pathname: "/cubemeet", params: { id: cubemeetId } });
  }

  const canChange = rights.canManage && !concluded;

  function openDialog(event: CubemeetEvent) {
    setPhase("ready");
    setFailedText(undefined);
    setTarget(event);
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
    void removeEvent(cubemeetId, target.code).then((result) => {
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

  const title = view === "ready" ? "Events (" + items.length + ")" : "Events";

  let body: ReactNode;
  if (view === "loading") {
    body = <ListSkeleton />;
  } else if (view === "error") {
    body = (
      <StateBlock
        icon="cloud-offline-outline"
        title="Couldn't load events"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </StateBlock>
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
        {items.length === 0 ? (
          <StateBlock
            icon="cube-outline"
            title="No events yet"
            line={
              canChange
                ? "Add the events people can compete in."
                : "The organizers haven't added events yet."
            }
          />
        ) : (
          <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
            {items.map((event, index) => (
              <EventRow
                key={event.code}
                event={event}
                isFirst={index === 0}
                onRemove={canChange ? () => openDialog(event) : undefined}
              />
            ))}
          </View>
        )}
        {canChange ? (
          <View className="mt-4">
            <PillButton
              label="Add events"
              icon="add"
              variant="primary"
              onPress={() => setSheetOpen(true)}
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

      <AddEventsSheet
        visible={sheetOpen}
        cubemeetId={cubemeetId}
        existingCodes={items.map((event) => event.code)}
        onClose={() => setSheetOpen(false)}
        onAdded={retry}
      />
      <RemoveEventDialog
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
