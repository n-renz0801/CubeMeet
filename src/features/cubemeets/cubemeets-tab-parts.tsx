import { Ionicons } from "@expo/vector-icons";
import { useRef, useState, type ComponentProps } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CubemeetCover } from "./cubemeet-cover";
import type { CubemeetStatus } from "./cubemeets-api";
import type { CubemeetListItem, CubemeetRole } from "./cubemeets-list";
import type { ListedCubemeet, ListedStatus } from "./list-cubemeets-api";

// The look of the Cubemeets tab lives in this file (layout only, no data logic), so a later full
// redesign only touches this file. Corner scale (owner, 19 Dec 2026): cards and groups 16, inputs
// and anything nested in a padded card 10, icon tiles about 22 percent of the side, chips and
// circles fully rounded. Icons beside bold or medium text are the FILLED variants.

// Plain color strings for icons and placeholders. They mirror tokens: `primary` and gray-600.
const PRIMARY = "#2457F5";
const MUTED = "#4B5563";

type IconName = ComponentProps<typeof Ionicons>["name"];

// The status is always a word, so the colored dot is never the only signal. The dot colors are
// existing tokens (status-warning, primary, status-ongoing) and a neutral gray.
export const STATUS_STYLE: Record<CubemeetStatus, { label: string; dot: string }> = {
  draft: { label: "Draft", dot: "bg-status-warning" },
  upcoming: { label: "Upcoming", dot: "bg-primary" },
  ongoing: { label: "Ongoing", dot: "bg-status-ongoing" },
  concluded: { label: "Concluded", dot: "bg-gray-400" },
};

export const ROLE_LABEL: Record<CubemeetRole, string | null> = {
  creator: "Creator",
  organizer: "Organizer",
  participant: null,
};

export type Filter = "all" | ListedStatus;

export const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ongoing", label: "Ongoing" },
  { key: "upcoming", label: "Upcoming" },
  { key: "concluded", label: "Concluded" },
];

// A draft may have no name. The placeholder text is still an open design question.
export function cubemeetTitle(item: { name: string }): string {
  return item.name.trim() === "" ? "Untitled Cubemeet" : item.name;
}

function StatusLabel({ status }: { status: CubemeetStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <View className="flex-row items-center gap-2">
      <View className={"h-2 w-2 rounded-full " + style.dot} />
      <Text className="font-body-medium text-sm text-gray-700">{style.label}</Text>
    </View>
  );
}

function RoleChip({ role }: { role: CubemeetRole }) {
  const label = ROLE_LABEL[role];
  if (!label) return null;
  return (
    <View className="flex-row items-center gap-1 rounded-full bg-primary/10 px-3 py-1">
      <Ionicons name="people" size={14} color={PRIMARY} />
      <Text className="font-body-medium text-sm text-primary">{label}</Text>
    </View>
  );
}

function MetaRow({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View className="max-w-full flex-row items-center gap-2">
      <Ionicons name={icon} size={16} color={MUTED} />
      <Text numberOfLines={1} className="shrink font-body text-sm text-gray-600">
        {text}
      </Text>
    </View>
  );
}

// The search field: a white field with the card shadow and a blue ring while it has focus.
export function SearchField({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[CARD_SHADOW, { borderWidth: 2, borderColor: focused ? PRIMARY : "transparent" }]}
      className="h-[50px] flex-row items-center rounded-[10px] bg-card pl-3"
    >
      <Ionicons name="search" size={20} color={MUTED} />
      <TextInput
        ref={inputRef}
        accessibilityLabel="Search Cubemeets"
        placeholder="Search Cubemeets"
        placeholderTextColor={MUTED}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={60}
        className="ml-2 h-12 flex-1 p-0 font-body text-base text-ink"
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => {
            onChangeText("");
            inputRef.current?.focus();
          }}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="close-circle" size={20} color={MUTED} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function CreateCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Create Cubemeet. Start a new meetup or competition."
      onPress={onPress}
      style={CARD_SHADOW}
      className="flex-row items-center gap-3 rounded-[16px] bg-card p-4 active:opacity-90"
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: 44, height: 44, borderRadius: 10 }}
        className="items-center justify-center bg-primary/10"
      >
        <Ionicons name="cube" size={24} color={PRIMARY} />
      </View>
      <View className="flex-1">
        <Text className="font-heading text-lg text-ink">Create Cubemeet</Text>
        <Text className="mt-1 font-body text-sm text-gray-600">
          Start a new meetup or competition.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={MUTED} />
    </Pressable>
  );
}

// The heading of a section: a filled icon, the bold title, a count and a See all link.
export function SectionHeading({
  icon,
  title,
  count,
  onSeeAll,
}: {
  icon: IconName;
  title: string;
  count: number;
  onSeeAll: () => void;
}) {
  return (
    <View className="mb-2 flex-row items-center">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text
        accessibilityRole="header"
        accessibilityLabel={title + ", " + count}
        className="ml-2 font-heading text-xl text-ink"
      >
        {title}
      </Text>
      <View className="ml-3 min-w-[28px] items-center rounded-full bg-gray-200 px-2 py-1">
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
        accessibilityLabel={"See all " + title.toLocaleLowerCase()}
        onPress={onSeeAll}
        className="min-h-[44px] flex-row items-center justify-center pl-2"
      >
        <Text className="font-body-medium text-base text-primary">See all</Text>
        <Ionicons name="chevron-forward" size={18} color={PRIMARY} />
      </Pressable>
    </View>
  );
}

// The status pills under the drafts: All, Ongoing, Upcoming, Concluded (drafts are not part of it).
// Four equal pills in one row, no track behind them. The selected pill is solid primary with white
// text; the others are white cards with the card shadow.
export function FilterSwitch({
  selected,
  onSelect,
}: {
  selected: Filter;
  onSelect: (filter: Filter) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-2">
      {FILTERS.map((filter) => {
        const isSelected = filter.key === selected;
        return (
          <Pressable
            key={filter.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={filter.label}
            onPress={() => onSelect(filter.key)}
            style={isSelected ? undefined : CARD_SHADOW}
            className={
              "h-[44px] flex-1 items-center justify-center rounded-full px-2 " +
              (isSelected ? "bg-primary" : "bg-card")
            }
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              className={
                isSelected
                  ? "font-body-semibold text-[14px] text-white"
                  : "font-body-medium text-[14px] text-gray-700"
              }
            >
              {filter.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function DraftCard({ item, onResume }: { item: CubemeetListItem; onResume: () => void }) {
  return (
    <View style={CARD_SHADOW} className="rounded-[16px] bg-card p-3">
      <View className="flex-row gap-3">
        <CubemeetCover status="draft" />
        <View className="min-h-[84px] flex-1 justify-center">
          <Text numberOfLines={2} className="font-heading text-lg leading-6 text-ink">
            {cubemeetTitle(item)}
          </Text>
          <View className="mt-2">
            <StatusLabel status="draft" />
          </View>
          <Text className="mt-1 font-body text-sm text-gray-600">
            {item.savedLabel ? "Last saved " + item.savedLabel : "Not saved yet"}
          </Text>
        </View>
      </View>
      <View className="mt-3">
        <Button label="Resume draft" variant="tonal" onPress={onResume} />
      </View>
    </View>
  );
}

// A Cubemeet of the list. `role` is the signed-in person's role in it (a Creator or Organizer chip
// shows for their own).
export function MeetCard({
  item,
  role,
  onOpen,
}: {
  item: ListedCubemeet;
  role: CubemeetRole;
  onOpen: () => void;
}) {
  const spoken = [
    cubemeetTitle(item),
    STATUS_STYLE[item.status].label,
    item.dateLabel,
    item.placeLabel,
    item.communityName,
    ROLE_LABEL[role],
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onOpen}
      style={CARD_SHADOW}
      className="flex-row gap-3 rounded-[16px] bg-card p-3 active:opacity-90"
    >
      <CubemeetCover status={item.status} />
      <View className="flex-1">
        <Text numberOfLines={2} className="font-heading text-lg leading-6 text-ink">
          {cubemeetTitle(item)}
        </Text>
        <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-2">
          <StatusLabel status={item.status} />
          <RoleChip role={role} />
        </View>
        <View className="mt-2 gap-1">
          {item.dateLabel ? <MetaRow icon="calendar" text={item.dateLabel} /> : null}
          {item.placeLabel ? (
            <MetaRow
              icon={item.placeLabel === "Online" ? "globe" : "location"}
              text={item.placeLabel}
            />
          ) : null}
          {item.communityName ? <MetaRow icon="people" text={item.communityName} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

// Three card-shaped placeholders, used while the session or the list loads. Static on purpose
// (no animation): quiet and cheap.
export function CardSkeletonList() {
  return (
    <View
      accessible
      accessibilityLabel="Loading Cubemeets"
      accessibilityLiveRegion="polite"
      className="gap-3"
    >
      {[0, 1, 2].map((index) => (
        <View key={index} className="flex-row gap-3 rounded-[16px] bg-card p-3">
          <View style={{ width: 84, height: 84 }} className="rounded-[16px] bg-gray-200" />
          <View className="flex-1 justify-center gap-2">
            <View className="h-4 w-3/4 rounded-[6px] bg-gray-200" />
            <View className="h-3 w-1/2 rounded-[6px] bg-gray-200" />
            <View className="h-3 w-3/5 rounded-[6px] bg-gray-200" />
          </View>
        </View>
      ))}
    </View>
  );
}
