import { Ionicons } from "@expo/vector-icons";
import { router, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SearchField } from "@/components/ui/search-field";

import { LIST_FAILED_MESSAGE, listCommunities, type CommunityListItem } from "./communities-api";
import { CommunityCard } from "./community-card";
import { BAND_HEIGHT, COVER_HEIGHT, EMBLEM_SIZE } from "./community-cover";

// Same values as the `ink` and `primary` tokens in tailwind.config.js (Ionicons needs plain
// color strings), and Tailwind gray-200 and gray-300 for the loading skeleton.
const INK = "#151A24";
const PRIMARY = "#2457F5";
const GRAY_200 = "#E5E7EB";
const GRAY_300 = "#D1D5DB";

// Not wired yet: opening a community and creating one come with the detail and form steps.
const noop = () => undefined;

// Opens the detail screen of one community.
function openCommunity(id: string) {
  router.push({ pathname: "/communities/[id]", params: { id } });
}

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  // `search` is the text these items were loaded for, so the empty message matches them.
  | { status: "ready"; items: CommunityListItem[]; search: string };

export function CommunitiesList() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  // `query` is what the field shows; `applied` follows it after a short pause so the database is
  // not asked on every key press.
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    const trimmed = query.trim();
    const timer = setTimeout(() => setApplied(trimmed), trimmed === "" ? 0 : 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Coming back to this tab (for example after creating a community) reloads quietly.
  useEffect(() => navigation.addListener("focus", () => setAttempt((n) => n + 1)), [navigation]);

  useEffect(() => {
    let cancelled = false;
    listCommunities(applied).then((result) => {
      if (cancelled) return;
      setState((previous) => {
        if (result.ok) {
          return { status: "ready", items: result.items, search: applied };
        }
        // A failed quiet reload keeps the list that is already on screen for the same search.
        return previous.status === "ready" && previous.search === applied
          ? previous
          : { status: "error" };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [applied, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  let body;
  if (state.status === "loading") {
    body = <LoadingSkeleton />;
  } else if (state.status === "error") {
    body = (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
        <FormError message={LIST_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </ScrollView>
    );
  } else if (state.items.length === 0) {
    body =
      state.search === "" ? (
        <EmptyState
          title="No communities yet"
          message="Start the first one and bring your cubing crew together."
          actionLabel="Create community"
          actionVariant="primary"
          onAction={noop}
        />
      ) : (
        <EmptyState
          title={`No match for \u201C${state.search}\u201D`}
          message="Check the spelling or try part of the name."
          actionLabel="Clear search"
          actionVariant="tonal"
          onAction={() => setQuery("")}
        />
      );
  } else {
    body = (
      <FlatList
        data={state.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CommunityCard community={item} onPress={() => openCommunity(item.id)} />
        )}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="w-full max-w-[600px] flex-1 self-center">
        <View className="px-4 pb-4" style={{ paddingTop: insets.top + 12 }}>
          <View className="flex-row items-center">
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className="mr-2 flex-1 font-heading-extrabold text-[28px] leading-9 text-ink"
            >
              Communities
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New community"
              onPress={noop}
              className="mr-1 h-11 flex-row items-center rounded-lg bg-primary/10 pl-2 pr-3 active:bg-primary/20"
            >
              <Ionicons name="add" size={22} color={PRIMARY} />
              <Text className="ml-1 font-body-medium text-base text-primary">New</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => router.push("/notifications")}
              className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
            >
              <Ionicons name="notifications-outline" size={24} color={INK} />
            </Pressable>
          </View>
          <View className="mt-4">
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search communities"
              maxLength={50}
            />
          </View>
        </View>
        {body}
      </View>
    </View>
  );
}

function Separator() {
  return <View className="h-4" />;
}

type EmptyStateProps = {
  title: string;
  message: string;
  actionLabel: string;
  actionVariant: "primary" | "tonal";
  onAction: () => void;
};

// Used for "no communities yet" and "no search result": a pale sticker tile, a title, one line
// and one button. A ScrollView with handled taps keeps the button working while the keyboard is up.
function EmptyState({ title, message, actionLabel, actionVariant, onAction }: EmptyStateProps) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 40, paddingBottom: 24 }}
    >
      <View className="items-center">
        <StickerTile />
        <Text
          accessibilityRole="header"
          className="mt-6 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
        >
          {title}
        </Text>
        <Text className="mt-2 max-w-[300px] text-center font-body text-base text-gray-600">
          {message}
        </Text>
        <View className="mt-6 min-w-[200px]">
          <Button label={actionLabel} variant={actionVariant} onPress={onAction} />
        </View>
      </View>
    </ScrollView>
  );
}

// A pale 3x3 tile (decoration only).
const TILE_DARK = "#BFD0FF";
const TILE_LIGHT = "#DCE9FF";
const TILE_CELLS = [
  TILE_DARK,
  TILE_DARK,
  TILE_DARK,
  TILE_DARK,
  TILE_LIGHT,
  TILE_DARK,
  TILE_DARK,
  TILE_LIGHT,
  TILE_DARK,
];

function StickerTile() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-[72px] w-[72px] gap-0.5 overflow-hidden rounded-[20px] bg-surface"
    >
      {[0, 1, 2].map((row) => (
        <View key={row} className="flex-1 flex-row gap-0.5">
          {TILE_CELLS.slice(row * 3, row * 3 + 3).map((color, column) => (
            <View key={column} className="flex-1" style={{ backgroundColor: color }} />
          ))}
        </View>
      ))}
    </View>
  );
}

// Two gray cards in the shape of the real ones. The gentle pulse stops when the person has
// turned on Reduce Motion.
function LoadingSkeleton() {
  const [opacity] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduceMotion]);

  return (
    <Animated.View
      accessible
      accessibilityLabel="Loading communities"
      style={{ opacity, paddingHorizontal: 16, gap: 16 }}
    >
      <SkeletonCard />
      <SkeletonCard />
    </Animated.View>
  );
}

function SkeletonCard() {
  return (
    <View className="overflow-hidden rounded-[20px] bg-card">
      <View style={{ height: COVER_HEIGHT }}>
        <View style={{ height: BAND_HEIGHT, backgroundColor: GRAY_200 }} />
        <View
          className="absolute left-4 rounded-[20px] bg-card p-1"
          style={{ top: BAND_HEIGHT - EMBLEM_SIZE / 2, width: EMBLEM_SIZE, height: EMBLEM_SIZE }}
        >
          <View className="flex-1 rounded-2xl" style={{ backgroundColor: GRAY_300 }} />
        </View>
      </View>
      <View className="flex-row items-center px-4 pb-4 pt-3">
        <View className="h-[52px] flex-1 justify-center pr-3">
          <View
            className="h-5 w-[200px] max-w-full rounded-lg"
            style={{ backgroundColor: GRAY_200 }}
          />
          <View className="mt-2 h-3 w-20 rounded-md" style={{ backgroundColor: GRAY_200 }} />
        </View>
        <View className="flex-row">
          <View
            className="h-11 w-11 rounded-full border-[3px] border-card"
            style={{ backgroundColor: GRAY_200 }}
          />
          <View
            className="h-11 w-11 rounded-full border-[3px] border-card"
            style={{ backgroundColor: GRAY_200, marginLeft: -14 }}
          />
        </View>
      </View>
    </View>
  );
}
