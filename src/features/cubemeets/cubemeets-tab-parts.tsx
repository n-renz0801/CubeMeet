import { Ionicons } from "@expo/vector-icons";
import { useRef, useState, type ComponentProps } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CubemeetCover } from "./cubemeet-cover";
import type { CubemeetStatus } from "./cubemeets-api";
import type { CubemeetListItem, CubemeetRole } from "./cubemeets-list";
import { EventIcon } from "./event-icon";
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

// The search field: a white field with the card shadow and a blue ring while it has focus.
export function SearchField({
  value,
  onChangeText,
  label = "Search Cubemeets",
}: {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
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
        accessibilityLabel={label}
        placeholder={label}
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

export function CreateCard({
  onPress,
  title = "Create Cubemeet",
  line = "Start a new meetup or competition.",
  icon = "cube",
}: {
  onPress: () => void;
  title?: string;
  line?: string;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + ". " + line}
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
        <Ionicons name={icon} size={24} color={PRIMARY} />
      </View>
      <View className="flex-1">
        <Text className="font-heading text-lg text-ink">{title}</Text>
        <Text className="mt-1 font-body text-sm text-gray-600">{line}</Text>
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

const COVER_FALLBACK = 72;
const MAX_EVENT_ICONS = 5;

// The status on the new card: an 8 px dot and the word. The word is always shown, so the dot is
// never the only signal.
function CardStatus({ status }: { status: CubemeetStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <View className="flex-row items-center gap-[8px]">
      <View className={"h-[8px] w-[8px] rounded-full " + style.dot} />
      <Text className="font-body-semibold text-[13px] text-ink">{style.label}</Text>
    </View>
  );
}

// How many people are going: an outline people icon and the count.
function GoingCount({ count }: { count: number }) {
  return (
    <View className="shrink-0 flex-row items-center gap-[4px]">
      <Ionicons name="people-outline" size={16} color={MUTED} />
      <Text
        className="font-body text-[14px] text-gray-600"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {count + " going"}
      </Text>
    </View>
  );
}

// One detail of the card (date or place): an outline icon and one line of text.
function DetailItem({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View className="flex-1 flex-row items-center gap-[8px]">
      <Ionicons name={icon} size={16} color={MUTED} />
      <Text numberOfLines={1} className="shrink font-body text-[14px] text-gray-600">
        {text}
      </Text>
    </View>
  );
}

function Hairline() {
  return <View className="my-[12px] h-[1px] bg-ink/10" />;
}

// A Cubemeet of the list (layout N1, owner decision 21 Dec 2026): the cover and a text group on
// top, then the date and place, then the event icons. The whole card is one button. The cover is
// as tall as the text group (measured), so the two line up whatever the length of the title.
export function MeetCard({ item, onOpen }: { item: ListedCubemeet; onOpen: () => void }) {
  const [groupHeight, setGroupHeight] = useState<number | null>(null);
  const community = item.communityName ?? "Independent";
  const showDetails = item.dateLabel !== null || item.placeLabel !== null;
  const shownCodes = item.eventCodes.slice(0, MAX_EVENT_ICONS);
  const moreEvents = item.eventCount - shownCodes.length;
  const showEvents = shownCodes.length > 0;

  const eventsText = showEvents
    ? "events: " +
      item.eventNames.slice(0, MAX_EVENT_ICONS).join(", ") +
      (moreEvents > 0 ? " and " + moreEvents + " more" : "")
    : null;

  const spoken = [
    cubemeetTitle(item),
    STATUS_STYLE[item.status].label,
    item.dateLabel,
    item.placeLabel,
    community,
    eventsText,
    item.goingCount + " going",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onOpen}
      style={CARD_SHADOW}
      className="rounded-[16px] bg-card p-[16px] active:opacity-90"
    >
      <View className="flex-row items-start gap-[12px]">
        <CubemeetCover status={item.status} size={groupHeight ?? COVER_FALLBACK} radius={10} />
        <View
          className="flex-1"
          onLayout={(event) => {
            const height = Math.round(event.nativeEvent.layout.height);
            setGroupHeight((current) => (current === height ? current : height));
          }}
        >
          <View className="flex-row items-center justify-between gap-[8px]">
            <CardStatus status={item.status} />
            <GoingCount count={item.goingCount} />
          </View>
          <Text
            numberOfLines={2}
            className="mt-[8px] font-heading text-[20px] leading-[26px] text-ink"
          >
            {cubemeetTitle(item)}
          </Text>
          <Text numberOfLines={1} className="mt-[2px] font-body text-[14px] text-gray-600">
            {community}
          </Text>
        </View>
      </View>
      {showDetails ? (
        <View>
          <Hairline />
          <View className="flex-row gap-[16px]">
            {item.dateLabel ? <DetailItem icon="calendar-outline" text={item.dateLabel} /> : null}
            {item.placeLabel ? (
              <DetailItem
                icon={item.placeLabel === "Online" ? "globe-outline" : "location-outline"}
                text={item.placeLabel}
              />
            ) : null}
          </View>
        </View>
      ) : null}
      {showEvents ? (
        <View>
          <Hairline />
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="flex-row items-center gap-[12px]"
          >
            {shownCodes.map((code, index) => (
              <EventIcon key={code} code={code} name={item.eventNames[index]} hidden />
            ))}
            {moreEvents > 0 ? (
              <Text className="font-body-medium text-[13px] text-gray-600">{"+" + moreEvents}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}
// Three placeholders in the shape of the Cubemeet card (cover block, three text bars, a hairline
// and a row of event blocks), used while the session or the list loads. Static on purpose (no
// animation): quiet and cheap.
export function CardSkeletonList() {
  return (
    <View
      accessible
      accessibilityLabel="Loading Cubemeets"
      accessibilityLiveRegion="polite"
      className="gap-[16px]"
    >
      {[0, 1, 2].map((index) => (
        <View key={index} className="rounded-[16px] bg-card p-[16px]">
          <View className="flex-row items-start gap-[12px]">
            <View style={{ width: 72, height: 72 }} className="rounded-[10px] bg-gray-200" />
            <View className="flex-1 gap-[8px]">
              <View className="h-[13px] w-1/3 rounded-[6px] bg-gray-200" />
              <View className="h-[20px] w-3/4 rounded-[6px] bg-gray-200" />
              <View className="h-[14px] w-1/2 rounded-[6px] bg-gray-200" />
            </View>
          </View>
          <View className="my-[12px] h-[1px] bg-ink/10" />
          <View className="flex-row gap-[12px]">
            {[0, 1, 2, 3, 4].map((slot) => (
              <View
                key={slot}
                style={{ width: 22, height: 22 }}
                className="rounded-[6px] bg-gray-200"
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
