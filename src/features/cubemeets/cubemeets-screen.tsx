import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { StateBlock } from "@/features/friends/friends-screen";

import { useMyCubemeets, type CubemeetListItem, type CubemeetRole } from "./cubemeets-list";
import {
  CardSkeletonList,
  CreateCard,
  DraftCard,
  FilterSwitch,
  MeetCard,
  SearchField,
  SectionHeading,
  STATUS_STYLE,
  cubemeetTitle,
  type Filter,
} from "./cubemeets-tab-parts";
import { useCubemeetsList } from "./use-cubemeets-list";

// The corner size of the sheet under the header (owner scale: sheet top 28).
const SHEET_RADIUS = 28;
const MAX_DRAFTS = 3;
const NO_MATCH_LINE = "Check the spelling or try part of the name.";

// Every Cubemeet that is not a draft, for the chosen filter and search, 20 at a time.
function CubemeetsList({
  filter,
  search,
  roles,
}: {
  filter: Filter;
  search: string;
  roles: Map<string, CubemeetRole>;
}) {
  const { view, items, hasMore, stale, moreState, loadMore, retry } = useCubemeetsList(
    filter === "all" ? null : filter,
    search,
  );

  if (view === "loading") return <CardSkeletonList />;

  if (view === "error") {
    return (
      <StateBlock
        icon="cloud-offline"
        title="Couldn't load Cubemeets"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </StateBlock>
    );
  }

  if (items.length === 0) {
    if (search !== "") {
      return <StateBlock icon="search" title="No match" line={NO_MATCH_LINE} />;
    }
    if (filter === "all") {
      return (
        <StateBlock
          icon="calendar"
          title="No Cubemeets yet"
          line="Cubemeets that people create show up here."
        />
      );
    }
    return (
      <StateBlock
        icon="calendar"
        title={"No " + STATUS_STYLE[filter].label.toLocaleLowerCase() + " Cubemeets"}
        line="They show up here."
      />
    );
  }

  return (
    <View>
      <View accessibilityLiveRegion="polite" style={{ opacity: stale ? 0.5 : 1 }} className="gap-3">
        {items.map((item) => (
          <MeetCard
            key={item.id}
            item={item}
            role={roles.get(item.id) ?? "participant"}
            onOpen={() => router.push({ pathname: "/cubemeet", params: { id: item.id } })}
          />
        ))}
      </View>
      {hasMore ? (
        <View className="mt-4 items-center">
          {moreState === "error" ? (
            <Text className="mb-2 text-center font-body text-base text-gray-600">
              Couldn&apos;t load more.
            </Text>
          ) : null}
          <View className="w-48">
            <Button
              label={moreState === "error" ? "Try again" : "Load more"}
              variant="tonal"
              loading={moreState === "loading"}
              onPress={loadMore}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// The Cubemeets tab: ONE list of every Cubemeet that is not a draft (owner, 19 Dec 2026), so that
// everyone can find Cubemeets to join, watch one that is Ongoing, or see the records of a
// Concluded one. The switch filters by status, the search field searches all names, and the
// person's own drafts stay in their own section above the list. A Cubemeet the person created or
// helps to run carries a Creator or Organizer chip. All layout is in cubemeets-tab-parts.tsx.
export function CubemeetsScreen() {
  const { session, isLoading } = useSession();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // The header is blue behind the status bar, so its icons turn white while this tab is focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  // The person's own Cubemeets: their drafts, and their role in each Cubemeet for the chip.
  const { state } = useMyCubemeets(session !== null);
  const mine: CubemeetListItem[] = state.kind === "ready" ? state.items : [];
  const roles = new Map<string, CubemeetRole>();
  for (const item of mine) roles.set(item.id, item.role);

  const search = query.trim();
  const needle = search.toLocaleLowerCase();
  const drafts = mine.filter(
    (item) =>
      item.status === "draft" &&
      (needle === "" || cubemeetTitle(item).toLocaleLowerCase().includes(needle)),
  );
  const signedIn = session !== null;

  let body;
  if (isLoading) {
    body = <CardSkeletonList />;
  } else if (!signedIn) {
    body = (
      <StateBlock
        icon="cube"
        title="Log in to see Cubemeets"
        line="Log in to find Cubemeets, join them and run your own."
      >
        <View className="mt-4 w-40">
          <Button label="Log in" onPress={() => router.push("/login")} />
        </View>
      </StateBlock>
    );
  } else {
    body = (
      <View>
        <CreateCard onPress={() => router.push("/create-cubemeet")} />
        {drafts.length > 0 ? (
          <View className="mt-6">
            <SectionHeading
              icon="document-text"
              title="Drafts"
              count={drafts.length}
              onSeeAll={() => router.push("/your-drafts")}
            />
            <View className="gap-3">
              {drafts.slice(0, MAX_DRAFTS).map((item) => (
                <DraftCard
                  key={item.id}
                  item={item}
                  onResume={() =>
                    router.push({ pathname: "/create-cubemeet", params: { id: item.id } })
                  }
                />
              ))}
            </View>
          </View>
        ) : null}
        <View className="mt-6">
          <FilterSwitch selected={filter} onSelect={setFilter} />
          <View className="mt-6">
            <CubemeetsList filter={filter} search={search} roles={roles} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Cubemeets" large />

      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-6">
          {signedIn ? (
            <View className="mb-4">
              <SearchField value={query} onChangeText={setQuery} />
            </View>
          ) : null}
          {body}
        </View>
      </ScrollView>
    </View>
  );
}
