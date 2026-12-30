import { router, useScrollToTop } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/components/ui/app-header";
import { Button } from "@/components/ui/button";
import { HeaderButton } from "@/components/ui/header-button";
import { OutOfDateNote } from "@/components/ui/out-of-date-note";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, NoMatches, StateBlock } from "@/components/ui/state-block";
import { TAB_ROOM } from "@/components/ui/tab-pill";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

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
  // `query` is what the field shows; `applied` follows it after a short pause so the database is
  // not asked on every key press.
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [state, setState] = useState<LoadState>({ status: "loading" });
  // The last read failed. With a list on screen it stays there, marked as out of date.
  const [failed, setFailed] = useState(false);
  // Only the newest read may change the list.
  const latest = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    const timer = setTimeout(() => setApplied(trimmed), trimmed === "" ? 0 : 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadMine = useCallback(
    () =>
      fetchMyCommunities(userId).then((result) => {
        if (result.ok) setMine(result.items);
      }),
    [userId],
  );

  const insets = useSafeAreaInsets();
  const scroller = useRef<FlatList>(null);
  useScrollToTop(scroller);

  const loadList = useCallback(() => {
    const call = ++latest.current;
    return listCommunities(applied).then((result) => {
      if (call !== latest.current) return;
      setFailed(!result.ok);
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
  }, [applied]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);
  useEffect(() => {
    void loadList();
  }, [loadList]);

  const refresh = useCallback(() => Promise.all([loadMine(), loadList()]), [loadMine, loadList]);
  const { refreshing, onRefresh } = usePullRefresh(refresh);
  // Coming back to this tab (for example after creating a community) reloads quietly.
  useRefreshOnReturn(refresh);

  function retry() {
    setState({ status: "loading" });
    void refresh();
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
      <NoMatches>
        <View className="mt-4 min-w-[160px]">
          <Button label="Clear search" variant="tonal" onPress={() => setQuery("")} />
        </View>
      </NoMatches>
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
      <Text className="px-1 font-body text-base text-muted">
        You&apos;ve joined every community.
      </Text>
    );
  }

  return (
    <View className="flex-1 bg-card">
      <AppHeader
        title="Communities"
        large
        showBell
        right={
          <HeaderButton
            icon="add"
            label="Create community"
            onPress={() => router.push("/communities/new")}
          />
        }
      />
      {failed && ready ? <OutOfDateNote /> : null}
      <FlatList
        ref={scroller}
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
              <SearchField value={query} onChangeText={setQuery} placeholder="Search communities" />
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
        contentContainerStyle={{ paddingBottom: insets.bottom + TAB_ROOM }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </View>
  );
}

function Separator() {
  return <View className="h-[16px]" />;
}
