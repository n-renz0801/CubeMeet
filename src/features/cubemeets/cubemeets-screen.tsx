import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { StateBlock } from "@/features/friends/friends-screen";

import { CubemeetCover } from "./cubemeet-cover";
import type { CubemeetStatus } from "./cubemeets-api";
import { useMyCubemeets, type CubemeetListItem, type CubemeetRole } from "./cubemeets-list";
import type { ListedCubemeet, ListedStatus } from "./list-cubemeets-api";
import { useCubemeetsList } from "./use-cubemeets-list";

// Same values as the `primary` and `ink` tokens (icons and placeholders need plain color strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
// The search pill on the sheet: pale blue fill, placeholder about 4.9 to 1 on it.
const SEARCH_FILL = "#E8EDFC";
const PLACEHOLDER = "#5B6478";
const SKELETON = "#DDE1EA";

// Barely-there shadows (owner: "more subtle, premium"): a very wide, very faint blur in the
// header navy. Android draws its own shadow from `elevation` and cannot blur this softly, so it
// uses the lowest elevation.
const CARD_SHADOW = {
  shadowColor: "#0B1F66",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.035,
  shadowRadius: 24,
  elevation: 1,
} as const;
const SEGMENT_SHADOW = {
  shadowColor: "#0B1F66",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 3,
  elevation: 1,
} as const;
const GLOW_SHADOW = {
  shadowColor: "#2457F5",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.15,
  shadowRadius: 8,
  elevation: 2,
} as const;
// Extra height of the header and the corner size of the sheet (owner, 9 Dec 2026). Change these
// two numbers to tune the look.
const HEADER_EXTRA = 24;
const SHEET_RADIUS = 28;

const MAX_PER_SECTION = 3;
const NO_MATCH_LINE = "Check the spelling or try part of the name.";

// Chip colors from the approved picture p5-01. Each text and fill pair is above 4.5 to 1. The
// status is always written as a word, so color is never the only signal. Plain constants on
// purpose: no new tokens in tailwind.config.js yet.
const STATUS_STYLE: Record<
  CubemeetStatus,
  { label: string; fill: string; text: string; dot: string }
> = {
  draft: { label: "Draft", fill: "#FFEDD5", text: "#9A3412", dot: "#C2570C" },
  ongoing: { label: "Ongoing", fill: "#DCFCE7", text: "#166534", dot: "#17803D" },
  upcoming: { label: "Upcoming", fill: "#EDE9FE", text: "#6D28D9", dot: "#7C3AED" },
  concluded: { label: "Concluded", fill: "#F3F4F6", text: "#4B5563", dot: "#6B7280" },
};

const DRAFTS_TITLE = "Drafts";

type Filter = "all" | ListedStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ongoing", label: "Ongoing" },
  { key: "upcoming", label: "Upcoming" },
  { key: "concluded", label: "Concluded" },
];

// The header navy, for the selected label on the switch (same as the Friends screen).
const NAVY = "#1B3FB8";

const ROLE_LABEL: Record<CubemeetRole, string | null> = {
  creator: "Creator",
  organizer: "Organizer",
  participant: null,
};

// A draft may have no name. The placeholder text is still an open design question.
function cubemeetTitle(item: { name: string }): string {
  return item.name.trim() === "" ? "Untitled Cubemeet" : item.name;
}

function StatusChip({ status }: { status: CubemeetStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <View
      className="shrink-0 flex-row items-center gap-1 rounded-full px-3 py-1"
      style={{ backgroundColor: style.fill }}
    >
      {status === "draft" ? (
        <Ionicons name="document-text-outline" size={14} color={style.text} />
      ) : null}
      <Text className="font-body-medium text-sm" style={{ color: style.text }}>
        {style.label}
      </Text>
    </View>
  );
}

function RoleChip({ role }: { role: CubemeetRole }) {
  const label = ROLE_LABEL[role];
  if (!label) return null;
  return (
    <View className="mt-2 flex-row items-center gap-1 self-start rounded-full bg-gray-100 px-3 py-1">
      <Ionicons name="people-outline" size={14} color="#374151" />
      <Text className="font-body-medium text-sm text-gray-700">{label}</Text>
    </View>
  );
}

// The switch under the drafts: All, Ongoing, Upcoming, Concluded (same look as the Received and
// Sent switch on the Friends screen). Drafts are not part of it.
function FilterSwitch({
  selected,
  onSelect,
}: {
  selected: Filter;
  onSelect: (filter: Filter) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-2xl bg-primary/10 p-1">
      {FILTERS.map((filter) => {
        const isSelected = filter.key === selected;
        return (
          <Pressable
            key={filter.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={filter.label}
            onPress={() => onSelect(filter.key)}
            style={isSelected ? SEGMENT_SHADOW : undefined}
            className={
              "min-h-[44px] flex-1 items-center justify-center rounded-xl px-1" +
              (isSelected ? " bg-card" : "")
            }
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className={
                isSelected ? "font-body-medium text-sm" : "font-body-medium text-sm text-gray-600"
              }
              style={isSelected ? { color: NAVY } : undefined}
            >
              {filter.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function CreateCard() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Create Cubemeet. Start a new meetup or competition."
      onPress={() => router.push("/create-cubemeet")}
      style={CARD_SHADOW}
      className="flex-row items-center gap-4 rounded-[20px] bg-card p-4 active:opacity-90"
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10"
      >
        <Ionicons name="cube-outline" size={30} color={PRIMARY} />
      </View>
      <View className="flex-1">
        <Text className="font-heading text-xl text-ink">Create Cubemeet</Text>
        <Text className="mt-0.5 font-body text-base text-gray-600">
          Start a new meetup or competition.
        </Text>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={GLOW_SHADOW}
        className="h-11 w-11 items-center justify-center rounded-full bg-primary"
      >
        <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

// The heading of the drafts section: the title, a count and a See all link.
function SectionHeading({
  title,
  count,
  onSeeAll,
}: {
  title: string;
  count: number;
  onSeeAll: () => void;
}) {
  return (
    <View className="mb-2 flex-row items-center">
      <Text
        accessibilityRole="header"
        accessibilityLabel={title + ", " + count}
        className="font-heading text-xl text-ink"
      >
        {title}
      </Text>
      <View className="ml-3 min-w-[28px] items-center rounded-full bg-gray-200 px-2 py-0.5">
        <Text
          className="font-body-medium text-sm text-gray-700"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {count}
        </Text>
      </View>
      <View className="flex-1" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"See all " + title}
        onPress={onSeeAll}
        className="min-h-[44px] flex-row items-center justify-center pl-2"
      >
        <Text className="font-body-medium text-base text-primary">See all</Text>
        <Ionicons name="chevron-forward" size={18} color={PRIMARY} />
      </Pressable>
    </View>
  );
}

function DraftCard({ item }: { item: CubemeetListItem }) {
  return (
    <View style={CARD_SHADOW} className="rounded-[20px] bg-card p-3">
      <View className="flex-row gap-3">
        <CubemeetCover status="draft" />
        <View className="min-h-[84px] flex-1 justify-center">
          <View className="flex-row items-start gap-2">
            <Text numberOfLines={2} className="flex-1 font-heading text-lg leading-6 text-ink">
              {cubemeetTitle(item)}
            </Text>
            <StatusChip status="draft" />
          </View>
          <Text className="mt-1 font-body text-base text-gray-600">
            {item.savedLabel ? "Last saved " + item.savedLabel : "Not saved yet"}
          </Text>
        </View>
      </View>
      <View className="mt-3">
        <Button
          label="Resume Draft"
          variant="tonal"
          onPress={() => router.push({ pathname: "/create-cubemeet", params: { id: item.id } })}
        />
      </View>
    </View>
  );
}

// A Cubemeet of the list. `role` is the signed-in person's role in it (a Creator or Organizer chip
// shows for their own), taken from their own Cubemeets.
function MeetCard({ item, role }: { item: ListedCubemeet; role: CubemeetRole }) {
  const roleLabel = ROLE_LABEL[role];
  const spoken = [
    cubemeetTitle(item),
    STATUS_STYLE[item.status].label,
    item.dateLabel,
    item.placeLabel,
    item.communityName,
    roleLabel,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={() => router.push({ pathname: "/cubemeet", params: { id: item.id } })}
      style={CARD_SHADOW}
      className="flex-row gap-3 rounded-[20px] bg-card p-3 active:opacity-90"
    >
      <CubemeetCover status={item.status} />
      <View className="flex-1">
        <View className="flex-row items-start gap-2">
          <Text numberOfLines={2} className="flex-1 font-heading text-lg leading-6 text-ink">
            {cubemeetTitle(item)}
          </Text>
          <StatusChip status={item.status} />
        </View>
        <View className="mt-1.5 flex-row flex-wrap items-center gap-x-3 gap-y-1">
          {item.dateLabel ? (
            <View className="flex-row items-center gap-1">
              <Ionicons name="calendar-outline" size={16} color={INK} />
              <Text className="font-body text-sm text-ink">{item.dateLabel}</Text>
            </View>
          ) : null}
          {item.placeLabel ? (
            <View className="max-w-full shrink flex-row items-center gap-1">
              <Ionicons
                name={item.placeLabel === "Online" ? "globe-outline" : "location-outline"}
                size={16}
                color={INK}
              />
              <Text numberOfLines={1} className="shrink font-body text-sm text-ink">
                {item.placeLabel}
              </Text>
            </View>
          ) : null}
        </View>
        {item.communityName ? (
          <View className="mt-1 max-w-full flex-row items-center gap-1">
            <Ionicons name="people-outline" size={16} color={INK} />
            <Text numberOfLines={1} className="shrink font-body text-sm text-ink">
              {item.communityName}
            </Text>
          </View>
        ) : null}
        <RoleChip role={role} />
      </View>
    </Pressable>
  );
}

function ListSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading Cubemeets"
      accessibilityLiveRegion="polite"
      className="gap-3"
    >
      {[0, 1, 2].map((index) => (
        <View key={index} className="flex-row gap-3 rounded-[20px] bg-card p-3">
          <View style={{ width: 84, height: 84, borderRadius: 14, backgroundColor: SKELETON }} />
          <View className="flex-1 justify-center gap-2">
            <View
              style={{ width: "75%", height: 14, borderRadius: 6, backgroundColor: SKELETON }}
            />
            <View
              style={{ width: "50%", height: 11, borderRadius: 6, backgroundColor: SKELETON }}
            />
            <View
              style={{ width: "60%", height: 11, borderRadius: 6, backgroundColor: SKELETON }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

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

  if (view === "loading") return <ListSkeleton />;

  if (view === "error") {
    return (
      <StateBlock
        icon="cloud-offline-outline"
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
      return <StateBlock icon="search-outline" title="No match" line={NO_MATCH_LINE} />;
    }
    if (filter === "all") {
      return (
        <StateBlock
          icon="calendar-outline"
          title="No Cubemeets yet"
          line="Cubemeets that people create show up here."
        />
      );
    }
    return (
      <StateBlock
        icon="calendar-outline"
        title={"No " + STATUS_STYLE[filter].label.toLocaleLowerCase() + " Cubemeets"}
        line="They show up here."
      />
    );
  }

  return (
    <View>
      <View accessibilityLiveRegion="polite" style={{ opacity: stale ? 0.5 : 1 }} className="gap-3">
        {items.map((item) => (
          <MeetCard key={item.id} item={item} role={roles.get(item.id) ?? "participant"} />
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
// helps to run carries a Creator or Organizer chip.
export function CubemeetsScreen() {
  const { session, isLoading } = useSession();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const inputRef = useRef<TextInput>(null);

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
    body = null;
  } else if (!signedIn) {
    body = (
      <StateBlock
        icon="cube-outline"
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
        <CreateCard />
        {drafts.length > 0 ? (
          <View className="mt-6">
            <SectionHeading
              title={DRAFTS_TITLE}
              count={drafts.length}
              onSeeAll={() => router.push("/your-drafts")}
            />
            <View className="gap-3">
              {drafts.slice(0, MAX_PER_SECTION).map((item) => (
                <DraftCard key={item.id} item={item} />
              ))}
            </View>
          </View>
        ) : null}
        <View className="mt-6">
          <FilterSwitch selected={filter} onSelect={setFilter} />
          <View className="mt-4">
            <CubemeetsList filter={filter} search={search} roles={roles} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Cubemeets" large paleBell decoration={<HeaderBackdrop />}>
        <View style={{ height: HEADER_EXTRA }} />
      </GradientHeader>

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
        <View className="w-full max-w-[420px] self-center px-4 pt-5">
          {signedIn ? (
            <View
              className="mb-4 h-[50px] flex-row items-center rounded-2xl pl-3"
              style={{
                backgroundColor: SEARCH_FILL,
                borderWidth: 2,
                borderColor: focused ? PRIMARY : "transparent",
              }}
            >
              <Ionicons name="search" size={22} color={NAVY} />
              <TextInput
                ref={inputRef}
                accessibilityLabel="Search Cubemeets"
                placeholder="Search Cubemeets"
                placeholderTextColor={PLACEHOLDER}
                value={query}
                onChangeText={setQuery}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={60}
                className="ml-2 h-12 flex-1 p-0 font-body text-base text-ink"
              />
              {query.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Ionicons name="close" size={22} color={INK} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {body}
        </View>
      </ScrollView>
    </View>
  );
}

// The header backdrop, copied from the owner's reference picture (colors measured from it):
// deep cobalt in the middle, a little brighter to the right, a light cyan-blue glow at the left
// edge, a lighter wave in the lower right and one thin light arc. It covers the whole header
// gradient, so the approved navy gradient does not show on this screen. Decoration only. The
// white title sits on the darkest part; the left glow reaches the first letter, which is large
// bold text (about 3.6 to 1, above the 3 to 1 for large text).
function HeaderBackdrop() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <LinearGradient
        colors={["#0B46D2", "#0D4DE4"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["#4793FD", "rgba(71,147,253,0)"]}
        start={{ x: 0, y: 0.4 }}
        end={{ x: 1, y: 0.6 }}
        style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "46%" }}
      />
      <View
        style={{
          position: "absolute",
          right: -170,
          bottom: -150,
          width: 540,
          height: 270,
          borderRadius: 135,
          overflow: "hidden",
          transform: [{ rotate: "-16deg" }],
        }}
      >
        <LinearGradient
          colors={["rgba(94,163,253,0)", "#5EA3FD"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        style={{
          position: "absolute",
          right: -130,
          top: -60,
          width: 440,
          height: 300,
          borderRadius: 150,
          borderWidth: 1.5,
          borderColor: "rgba(255,255,255,0.28)",
          transform: [{ rotate: "-12deg" }],
        }}
      />
    </View>
  );
}
