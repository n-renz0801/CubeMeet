import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { HeaderButton } from "@/components/ui/header-button";
import { LoadMore } from "@/components/ui/load-more";
import { Screen } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { colors } from "@/theme/colors";

import type { ListedStatus } from "./list-cubemeets-api";
import { CardSkeletonList, MeetCard } from "./meet-card";
import { useCubemeetsList } from "./use-cubemeets-list";
import { useMyDrafts } from "./use-my-drafts";

type Filter = "all" | "mine" | ListedStatus;

// The empty list of each filter says why it is empty.
const FILTERS: { key: Filter; label: string; emptyTitle: string; emptyLine: string }[] = [
  {
    key: "all",
    label: "All",
    emptyTitle: "No Cubemeets yet",
    emptyLine: "Create the first one with the plus button.",
  },
  {
    key: "mine",
    label: "Mine",
    emptyTitle: "None of yours yet",
    emptyLine: "Cubemeets you create, help run or register for show up here.",
  },
  {
    key: "ongoing",
    label: "Ongoing",
    emptyTitle: "No ongoing Cubemeets",
    emptyLine: "They show up here when an organizer starts one.",
  },
  {
    key: "upcoming",
    label: "Upcoming",
    emptyTitle: "No upcoming Cubemeets",
    emptyLine: "New Cubemeets show up here.",
  },
  {
    key: "concluded",
    label: "Concluded",
    emptyTitle: "No concluded Cubemeets",
    emptyLine: "Finished Cubemeets and their results show up here.",
  },
];

// The filter chips: one row that scrolls sideways when the screen is narrow.
function FilterChips({
  selected,
  onSelect,
}: {
  selected: Filter;
  onSelect: (filter: Filter) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -16 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 4, gap: 8 }}
    >
      {FILTERS.map(({ key, label }) => {
        const isSelected = key === selected;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={"Show " + label.toLocaleLowerCase()}
            onPress={() => onSelect(key)}
            style={isSelected ? undefined : CARD_SHADOW}
            className={
              "h-[44px] items-center justify-center rounded-full px-4 " +
              (isSelected ? "bg-primary" : "bg-card active:bg-gray-100")
            }
          >
            <Text
              className={
                "text-base " +
                (isSelected
                  ? "font-body-semibold text-on-primary"
                  : "font-body-medium text-gray-700")
              }
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function DraftsRow({ count }: { count: number }) {
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Drafts, " + count}
        onPress={() => router.push("/your-drafts")}
        className="min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5"
      >
        <Ionicons name="document-text" size={20} color={colors.primary} />
        <Text className="flex-1 font-body-medium text-base text-ink">
          {"Drafts (" + count + ")"}
        </Text>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
    </Card>
  );
}

// The Cubemeets tab: every Cubemeet that is not a draft, with a search and one filter. The
// person's drafts are one row that opens Your drafts.
export function CubemeetsScreen() {
  const { session, isLoading } = useSession();

  if (session) return <SignedInList />;
  return (
    <Screen title="Cubemeets" large>
      {isLoading ? (
        <CardSkeletonList />
      ) : (
        <LogInPrompt
          icon="cube"
          title="Log in to see Cubemeets"
          line="Log in to find Cubemeets, join them and run your own."
        />
      )}
    </Screen>
  );
}

function SignedInList() {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [refreshing, setRefreshing] = useState(false);
  const search = text.trim();
  const { state: draftsState } = useMyDrafts(true);
  const drafts = draftsState.kind === "ready" ? draftsState.items.length : 0;
  const list = useCubemeetsList({
    status: filter === "all" || filter === "mine" ? null : filter,
    mine: filter === "mine",
    communityId: null,
    search,
  });
  const chosen = FILTERS.find((item) => item.key === filter) ?? FILTERS[0];

  let body;
  if (list.view === "loading") {
    body = <CardSkeletonList />;
  } else if (list.view === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load Cubemeets"} onRetry={list.retry} />;
  } else if (list.items.length === 0) {
    body =
      search !== "" ? (
        <StateBlock
          icon="search"
          title="No match"
          line="Check the spelling or try part of the name."
        />
      ) : (
        <StateBlock icon="calendar" title={chosen.emptyTitle} line={chosen.emptyLine} />
      );
  } else {
    body = (
      <View>
        <View
          accessibilityLiveRegion="polite"
          style={{ opacity: list.stale ? 0.5 : 1 }}
          className="gap-4"
        >
          {list.items.map((item) => (
            <MeetCard
              key={item.id}
              item={item}
              onOpen={() => router.push({ pathname: "/cubemeet", params: { id: item.id } })}
            />
          ))}
        </View>
        {list.hasMore ? <LoadMore state={list.moreState} onPress={list.loadMore} /> : null}
      </View>
    );
  }

  return (
    <Screen
      title="Cubemeets"
      large
      showBell
      headerRight={
        <HeaderButton
          icon="add"
          label="Create Cubemeet"
          onPress={() => router.push("/create-cubemeet")}
        />
      }
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void list.refresh().finally(() => setRefreshing(false));
      }}
    >
      <View className="gap-4">
        <SearchField value={text} onChangeText={setText} placeholder="Search Cubemeets" />
        <FilterChips selected={filter} onSelect={setFilter} />
        {drafts > 0 ? <DraftsRow count={drafts} /> : null}
        {body}
      </View>
    </Screen>
  );
}
