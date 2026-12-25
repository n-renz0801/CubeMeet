import { router, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { HeaderButton } from "@/components/ui/header-button";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { useLightStatusBar } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";

import { listCommunities, type CommunityListItem } from "./communities-api";
import { CommunityCard } from "./community-card";
import { MyCommunitiesGroup } from "./my-communities";
import { fetchMyCommunities } from "./my-communities-api";

// Opens the detail screen of one community.
function openCommunity(id: string) {
  router.push({ pathname: "/communities/[id]", params: { id } });
}

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  // `search` is the text these items were loaded for, so the empty message matches them.
  | { status: "ready"; items: CommunityListItem[]; search: string };

export function CommunitiesList({ userId }: { userId: string }) {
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
    let cancelled = false;
    void fetchMyCommunities(userId).then((result) => {
      if (!cancelled && result.ok) setMine(result.items);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  useLightStatusBar();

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
    empty = <RowSkeleton label="Loading communities" />;
  } else if (state.status === "error") {
    empty = <ErrorBlock title={"Couldn\u2019t load communities"} onRetry={retry} />;
  } else if (state.search !== "") {
    empty = (
      <StateBlock
        icon="search"
        title={"No match for \u201C" + state.search + "\u201D"}
        line="Check the spelling or try part of the name."
      >
        <View className="mt-4 min-w-[160px]">
          <Button label="Clear search" variant="tonal" onPress={() => setQuery("")} />
        </View>
      </StateBlock>
    );
  } else if (state.items.length === 0) {
    empty = (
      <StateBlock
        icon="people"
        title="No communities yet"
        line="Start the first one with the plus button."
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
      <GradientHeader
        title="Communities"
        large
        right={
          <HeaderButton
            icon="add"
            label="Create community"
            onPress={() => router.push("/communities/new")}
          />
        }
      />
      <View
        className="flex-1 overflow-hidden bg-surface"
        style={{ marginTop: -HEADER_OVERLAP, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
      >
        <FlatList
          className="w-full max-w-[560px] self-center"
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
                <SearchField
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search communities"
                />
              </View>
              {ready && !searching && mine.length > 0 ? (
                <View className="mb-6">
                  <SectionHeading icon="people" title="Your communities" />
                  <MyCommunitiesGroup items={mine} />
                </View>
              ) : null}
              {ready && items.length > 0 ? (
                <SectionHeading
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

function Separator() {
  return <View className="h-[16px]" />;
}
