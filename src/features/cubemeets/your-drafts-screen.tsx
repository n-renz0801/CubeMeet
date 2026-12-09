import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader } from "@/components/ui/gradient-header";

import { CubemeetCover } from "./cubemeet-cover";
import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { DeleteDraftDialog, type DeletePhase } from "./delete-draft-dialog";
import { DraftsHeaderBackdrop } from "./drafts-header-backdrop";
import {
  DELETE_SHELL_STATE,
  DRAFTS_SHELL_STATE,
  SAMPLE_DRAFTS,
  type DraftListItem,
} from "./drafts-sample-data";

// Plain colors for the skeleton blocks, the state tiles and the trash button (same values as the
// Cubemeets tab states). Each text and fill pair is above 4.5 to 1.
const SKELETON = "#DDE1EA";
const EMPTY_TILE = "#EDE9FE";
const EMPTY_ICON = "#6D28D9";
const ERROR_TILE = "#FEE2E2";
const ERROR_ICON = "#B91C1C";
const DANGER_FILL = "#FDECEC";
const DANGER_ICON = "#B91C1C";

// How far the list sheet is pulled up under the header (smaller means the fade shows more).
const SHEET_PULL = 16;
const SHEET_RADIUS = 28;

// One wording everywhere (owner decision, 9 Dec 2026, session 50).
const UNTITLED = "Untitled Cubemeet";

// Shell only: how long the fake delete runs before it finishes (screen 08).
const FAKE_DELETE_MS = 900;

// Shell only: the screens these open are designed and built later.
function notBuilt(title: string, line: string) {
  Alert.alert(title, line);
}

function DraftRow({ item, onDelete }: { item: DraftListItem; onDelete: () => void }) {
  const named = item.name.trim() !== "";
  const title = named ? item.name : UNTITLED;

  return (
    <View style={CARD_SHADOW} className="flex-row items-center rounded-2xl bg-card p-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Resume " + title + ". Last saved " + item.savedLabel}
        onPress={() => notBuilt("Resume draft", "The shell reopens the Create flow here later.")}
        className="min-h-[56px] flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        <CubemeetCover status="draft" size={56} />
        <View className="flex-1">
          <Text
            numberOfLines={2}
            className={
              named
                ? "font-heading text-lg leading-6 text-ink"
                : "font-heading text-lg leading-6 text-gray-600"
            }
          >
            {title}
          </Text>
          <Text className="mt-0.5 font-body text-base text-gray-600">
            {"Last saved " + item.savedLabel}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Delete " + title}
        onPress={onDelete}
        style={{ backgroundColor: DANGER_FILL }}
        className="ml-2 h-11 w-11 items-center justify-center rounded-full active:opacity-80"
      >
        <Ionicons name="trash-outline" size={22} color={DANGER_ICON} />
      </Pressable>
    </View>
  );
}

function SkeletonRow() {
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-card p-3">
      <View style={{ width: 56, height: 56, borderRadius: 11, backgroundColor: SKELETON }} />
      <View className="flex-1 gap-2">
        <View style={{ width: "70%", height: 14, borderRadius: 6, backgroundColor: SKELETON }} />
        <View style={{ width: "45%", height: 11, borderRadius: 6, backgroundColor: SKELETON }} />
      </View>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: SKELETON }} />
    </View>
  );
}

// Loading: five static skeleton rows (no animation: quiet and cheap).
function DraftsLoading() {
  return (
    <View
      accessible
      accessibilityLabel="Loading your drafts"
      accessibilityLiveRegion="polite"
      className="gap-3"
    >
      <SkeletonRow />
      <SkeletonRow />
      <SkeletonRow />
      <SkeletonRow />
      <SkeletonRow />
    </View>
  );
}

function StatePanel({
  tile,
  title,
  line,
  children,
  icon,
}: {
  tile: string;
  title: string;
  line: string;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <View className="mt-10 items-center px-4">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-14 w-14 items-center justify-center self-center rounded-2xl"
        style={{ backgroundColor: tile }}
      >
        {icon}
      </View>
      <View className="mt-3 items-center">
        <Text accessibilityRole="header" className="text-center font-heading text-xl text-ink">
          {title}
        </Text>
        <Text className="mt-1 text-center font-body text-base text-gray-600">{line}</Text>
      </View>
      <View className="mt-4 w-48">{children}</View>
    </View>
  );
}

// Your drafts (screen 07, picture made with another AI, adjusted by Claude and approved by the
// owner on 9 Dec 2026, session 50). Every draft the person has started and not made live, newest
// saved first. Tap a row to resume it; the trash button deletes it after ONE confirmation
// (screen 08, DeleteDraftDialog). No "Draft" badge (owner request). The header copies the
// picture: a diagonal blue gradient, a cluster of small squares on the right that dissolves into
// a fade. The count sits right after the title as a translucent white pill (owner request); the
// number is bold 19 px, which counts as large text (3 to 1 needed, about 3.8 to 1 measured).
// Shell: DRAFTS_SHELL_STATE picks the state to draw, DELETE_SHELL_STATE the delete dialog state.
export function YourDraftsScreen() {
  const insets = useSafeAreaInsets();

  // Shell only: the list lives in state so a delete can remove the row. With a database this
  // becomes the loaded list, and "Delete draft" calls the delete and then reloads it.
  const [items, setItems] = useState<DraftListItem[]>(SAMPLE_DRAFTS);
  const [target, setTarget] = useState<DraftListItem | null>(null);
  const [phase, setPhase] = useState<DeletePhase>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // The header is blue behind the status bar, so its icons turn white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  const drafts = DRAFTS_SHELL_STATE === "ready" ? items : [];
  const kind = DRAFTS_SHELL_STATE === "ready" && drafts.length === 0 ? "empty" : DRAFTS_SHELL_STATE;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function openDelete(item: DraftListItem) {
    setPhase(DELETE_SHELL_STATE);
    setTarget(item);
  }

  function closeDelete() {
    if (timer.current) clearTimeout(timer.current);
    setTarget(null);
  }

  // Shell: a fake delete that runs for a moment. "error" fails every time; otherwise the row goes.
  function confirmDelete() {
    if (!target) return;
    const doomed = target;
    setPhase("deleting");
    timer.current = setTimeout(() => {
      if (DELETE_SHELL_STATE === "error") {
        setPhase("error");
        return;
      }
      setItems((list) => list.filter((draft) => draft.id !== doomed.id));
      setTarget(null);
    }, FAKE_DELETE_MS);
  }

  // The count shows when the list is known; it is hidden while loading and on error.
  const pill =
    kind === "ready" || kind === "empty" ? (
      <View
        accessible
        accessibilityLabel={drafts.length + (drafts.length === 1 ? " draft" : " drafts")}
        className="min-w-[34px] items-center rounded-full px-3 py-1"
        style={{ backgroundColor: "rgba(255,255,255,0.22)" }}
      >
        <Text
          className="font-heading text-[19px] leading-6 text-on-primary"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {drafts.length > 99 ? "99+" : drafts.length}
        </Text>
      </View>
    ) : null;

  let body: ReactNode;
  if (kind === "loading") {
    body = <DraftsLoading />;
  } else if (kind === "error") {
    body = (
      <StatePanel
        tile={ERROR_TILE}
        icon={<Ionicons name="cloud-offline-outline" size={28} color={ERROR_ICON} />}
        title="Couldn't load your drafts"
        line="Check your connection and try again."
      >
        <Button
          label="Try again"
          variant="tonal"
          onPress={() => Alert.alert("Try again", "The shell has nothing to reload yet.")}
        />
      </StatePanel>
    );
  } else if (kind === "empty") {
    body = (
      <StatePanel
        tile={EMPTY_TILE}
        icon={<Ionicons name="document-text-outline" size={28} color={EMPTY_ICON} />}
        title="No drafts"
        line="Cubemeets you start but do not finish show up here."
      >
        <Button label="Create Cubemeet" onPress={() => router.push("/create-cubemeet")} />
      </StatePanel>
    );
  } else {
    body = (
      <View className="gap-3">
        {drafts.map((item) => (
          <DraftRow key={item.id} item={item} onDelete={() => openDelete(item)} />
        ))}
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader onBack={goBack} showBell={false} decoration={<DraftsHeaderBackdrop />}>
        {/* Like the reference picture: the back circle is alone on the first row; the title with
            its count and the subtitle sit under it, all at the same left edge. */}
        <View className="mt-3 flex-row items-center gap-3">
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            className="shrink font-heading text-[28px] leading-[34px] text-on-primary"
          >
            Your drafts
          </Text>
          {pill}
        </View>
        <Text className="mt-1 font-body text-base text-on-primary">
          Pick up where you left off.
        </Text>
      </GradientHeader>

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -SHEET_PULL,
          backgroundColor: CREATE_PAGE_BG,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>

      <DeleteDraftDialog
        visible={target !== null}
        name={target ? target.name : ""}
        savedLabel={target ? target.savedLabel : ""}
        phase={phase}
        onCancel={closeDelete}
        onConfirm={confirmDelete}
      />
    </View>
  );
}
