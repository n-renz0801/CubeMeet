import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { StateBlock } from "@/features/friends/friends-screen";

import { CubemeetCover } from "./cubemeet-cover";
import { CubemeetsEmpty, CubemeetsError, CubemeetsLoading } from "./cubemeets-states";
import type { CubemeetStatus } from "./cubemeets-api";
import { useMyCubemeets, type CubemeetListItem, type CubemeetRole } from "./cubemeets-list";

// Same values as the `primary` and `ink` tokens (icons and placeholders need plain color strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
// The search pill on the sheet: pale blue fill, placeholder about 4.9 to 1 on it.
const SEARCH_FILL = "#E8EDFC";
const PLACEHOLDER = "#5B6478";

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

// The three status groups below the drafts, in the order of the picture.
const GROUPS: { status: Exclude<CubemeetStatus, "draft">; title: string }[] = [
  { status: "ongoing", title: "Ongoing" },
  { status: "upcoming", title: "Upcoming" },
  { status: "concluded", title: "Concluded" },
];

type Filter = "all" | Exclude<CubemeetStatus, "draft">;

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

// Shell only: the screens these open are designed and built later.
function notBuilt(title: string) {
  Alert.alert(title, "This screen is not built yet.");
}

// A draft may have no name. The placeholder text is still an open design question.
function cubemeetTitle(item: CubemeetListItem): string {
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

function SectionHeading({
  status,
  title,
  count,
  onSeeAll,
}: {
  status: CubemeetStatus;
  title: string;
  count: number;
  onSeeAll: () => void;
}) {
  return (
    <View className="mb-2 flex-row items-center">
      {status !== "draft" ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="mr-2 h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: STATUS_STYLE[status].dot }}
        />
      ) : null}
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
        <Button label="Resume Draft" variant="tonal" onPress={() => notBuilt("Resume draft")} />
      </View>
    </View>
  );
}

function MeetCard({ item }: { item: CubemeetListItem }) {
  const roleLabel = ROLE_LABEL[item.role];
  const spoken = [
    cubemeetTitle(item),
    STATUS_STYLE[item.status].label,
    item.dateLabel,
    item.placeLabel,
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
              <Ionicons name="location-outline" size={16} color={INK} />
              <Text numberOfLines={1} className="shrink font-body text-sm text-ink">
                {item.placeLabel}
              </Text>
            </View>
          ) : null}
        </View>
        <RoleChip role={item.role} />
      </View>
    </Pressable>
  );
}

// The Cubemeets tab (approved picture p5-01, shell with sample data). Shows the person's drafts
// and the Cubemeets they are in or run, grouped by status. A section with nothing in it is not
// shown. The search field filters this list only; Discover (screen 20) searches everything.
// The loading, empty and error states follow the mockup approved on 9 Dec 2026 (session 43):
// the Create card stays on screen, the search field and the switch do not.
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

  const { state, retry } = useMyCubemeets(session !== null);
  const source: CubemeetListItem[] = state.kind === "ready" ? state.items : [];
  const needle = query.trim().toLocaleLowerCase();
  const visible = source.filter(
    (item) => needle === "" || cubemeetTitle(item).toLocaleLowerCase().includes(needle),
  );
  const drafts = visible.filter((item) => item.status === "draft");
  // The switch shows whenever the person has any Cubemeet besides drafts, so it does not jump
  // while they type in the search field.
  const hasMeets = source.some((item) => item.status !== "draft");
  const signedIn = session !== null;
  const showSearch = signedIn && state.kind === "ready" && source.length > 0;

  function renderMeets(items: CubemeetListItem[]) {
    return (
      <View className="gap-3">
        {items.map((item) => (
          <MeetCard key={item.id} item={item} />
        ))}
      </View>
    );
  }

  function renderList() {
    if (filter === "all") {
      const groups = GROUPS.map((group) => ({
        group,
        items: visible.filter((item) => item.status === group.status),
      })).filter((entry) => entry.items.length > 0);
      if (groups.length === 0) {
        return <StateBlock icon="search-outline" title="No match" line={NO_MATCH_LINE} />;
      }
      return groups.map((entry, index) => (
        <View key={entry.group.status} className={index > 0 ? "mt-6" : ""}>
          <SectionHeading
            status={entry.group.status}
            title={entry.group.title}
            count={entry.items.length}
            onSeeAll={() => setFilter(entry.group.status)}
          />
          {renderMeets(entry.items.slice(0, MAX_PER_SECTION))}
        </View>
      ));
    }
    const items = visible.filter((item) => item.status === filter);
    if (items.length > 0) return renderMeets(items);
    if (needle !== "") {
      return <StateBlock icon="search-outline" title="No match" line={NO_MATCH_LINE} />;
    }
    const label = STATUS_STYLE[filter].label.toLocaleLowerCase();
    return (
      <StateBlock
        icon="calendar-outline"
        title={"No " + label + " Cubemeets"}
        line="They show up here."
      />
    );
  }

  let body;
  if (isLoading) {
    body = null;
  } else if (!signedIn) {
    body = (
      <StateBlock
        icon="cube-outline"
        title="Log in to see your Cubemeets"
        line="The Cubemeets you are in or run show up here."
      >
        <View className="mt-4 w-40">
          <Button label="Log in" onPress={() => router.push("/login")} />
        </View>
      </StateBlock>
    );
  } else if (state.kind === "loading") {
    body = (
      <View>
        <CreateCard />
        <CubemeetsLoading />
      </View>
    );
  } else if (state.kind === "error") {
    body = (
      <View>
        <CreateCard />
        <CubemeetsError onRetry={retry} />
      </View>
    );
  } else if (source.length === 0) {
    body = (
      <View>
        <CreateCard />
        <CubemeetsEmpty />
      </View>
    );
  } else if (visible.length === 0) {
    body = (
      <View>
        <CreateCard />
        <StateBlock icon="search-outline" title="No match" line={NO_MATCH_LINE} />
      </View>
    );
  } else {
    body = (
      <View>
        <CreateCard />
        {drafts.length > 0 ? (
          <View className="mt-6">
            <SectionHeading
              status="draft"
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
        {hasMeets ? (
          <View className="mt-6">
            <FilterSwitch selected={filter} onSelect={setFilter} />
            <View className="mt-4">{renderList()}</View>
          </View>
        ) : null}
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
          {showSearch ? (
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
                accessibilityLabel="Search your Cubemeets"
                placeholder="Search your Cubemeets"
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
