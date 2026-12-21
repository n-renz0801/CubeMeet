import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useNavigation } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, Animated, FlatList, Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { CreateCard, SearchField } from "@/features/cubemeets/cubemeets-tab-parts";

import { LIST_FAILED_MESSAGE, listCommunities, type CommunityListItem } from "./communities-api";
import { CommunityCard } from "./community-card";
import { MyCommunitiesGroup } from "./my-communities";
import { fetchMyCommunities } from "./my-communities-api";

// Same value as the `primary` token in tailwind.config.js (Ionicons needs a plain color
// string), and Tailwind gray-200 for the loading skeleton.
const PRIMARY = "#2457F5";
const GRAY_200 = "#E5E7EB";

// Opens the create form.
function openNewCommunity() {
  router.push("/communities/new");
}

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
  const { session } = useSession();
  const userId = session?.user.id;
  // Empty until read, or when that read fails: everything then shows under "All communities".
  const [mine, setMine] = useState<CommunityListItem[]>([]);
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
    if (!userId) return;
    let cancelled = false;
    void fetchMyCommunities(userId).then((result) => {
      if (!cancelled && result.ok) setMine(result.items);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  // The header is blue behind the status bar.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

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

  const ready = state.status === "ready" ? state : null;
  const searching = ready !== null && ready.search !== "";
  const joined = new Set(mine.map((item) => item.id));
  const items = !ready
    ? []
    : searching
      ? ready.items
      : ready.items.filter((item) => !joined.has(item.id));

  let empty;
  if (state.status === "loading") {
    empty = <LoadingSkeleton />;
  } else if (state.status === "error") {
    empty = (
      <View>
        <FormError message={LIST_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  } else if (state.search !== "") {
    empty = (
      <EmptyState
        title={`No match for \u201C${state.search}\u201D`}
        message="Check the spelling or try part of the name."
        actionLabel="Clear search"
        onAction={() => setQuery("")}
      />
    );
  } else if (state.items.length === 0) {
    empty = (
      <EmptyState
        title="No communities yet"
        message="Start the first one and bring your cubing crew together."
      />
    );
  } else {
    empty = (
      <Text className="px-1 font-body text-base text-gray-600">
        You&apos;ve joined every community.
      </Text>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Communities" large />
      <View
        className="flex-1 overflow-hidden bg-surface"
        style={{ marginTop: -HEADER_OVERLAP, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
      >
        <FlatList
          className="w-full max-w-[420px] self-center"
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CommunityCard
              community={item}
              joined={joined.has(item.id)}
              onPress={() => openCommunity(item.id)}
            />
          )}
          ListHeaderComponent={
            <View>
              <View className="mb-4">
                <SearchField value={query} onChangeText={setQuery} label="Search communities" />
              </View>
              <View className="mb-6">
                <CreateCard
                  title="Create community"
                  line="Bring your cubing crew together."
                  icon="people"
                  onPress={openNewCommunity}
                />
              </View>
              {ready && !searching && mine.length > 0 ? (
                <View className="mb-6">
                  <SectionTitle icon="people" title="Your communities" />
                  <MyCommunitiesGroup items={mine} />
                </View>
              ) : null}
              {ready && items.length > 0 ? (
                <SectionTitle
                  icon={searching ? "search" : "compass"}
                  title={
                    searching
                      ? "Results (" + items.length + ")"
                      : mine.length > 0
                        ? "Discover"
                        : "All communities"
                  }
                />
              ) : null}
            </View>
          }
          ListEmptyComponent={empty}
          ItemSeparatorComponent={Separator}
          contentContainerClassName="px-4 pt-6"
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />
      </View>
    </View>
  );
}

function SectionTitle({ icon, title }: { icon: "people" | "compass" | "search"; title: string }) {
  return (
    <View className="mb-2 flex-row items-center gap-2">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="font-heading text-xl text-ink">
        {title}
      </Text>
    </View>
  );
}

function Separator() {
  return <View className="h-[16px]" />;
}

type EmptyStateProps = {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

// Used for "no communities yet" and "no search result".
function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="items-center px-2 pt-4">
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
      {actionLabel && onAction ? (
        <View className="mt-6 min-w-[200px]">
          <Button label={actionLabel} variant="tonal" onPress={onAction} />
        </View>
      ) : null}
    </View>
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
    <Animated.View accessible accessibilityLabel="Loading communities" style={{ opacity, gap: 16 }}>
      <SkeletonCard />
      <SkeletonCard />
    </Animated.View>
  );
}

function SkeletonCard() {
  const bone = { backgroundColor: GRAY_200 };
  return (
    <View style={CARD_SHADOW} className="rounded-[16px] bg-card p-[16px]">
      <View className="flex-row items-center gap-3">
        <View className="h-14 w-14 rounded-2xl" style={bone} />
        <View className="flex-1 gap-2">
          <View className="h-5 w-2/3 rounded-lg" style={bone} />
          <View className="h-3 w-20 rounded-md" style={bone} />
        </View>
      </View>
      <View className="mt-3 h-11 w-24 rounded-full" style={bone} />
    </View>
  );
}
