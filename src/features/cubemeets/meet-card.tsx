import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { StatusChip, statusLabel } from "@/components/ui/status-chip";
import { colors } from "@/theme/colors";

import { CubemeetCover } from "./cubemeet-cover";
import { EventIcon } from "./event-icon";
import type { ListedCubemeet } from "./list-cubemeets-api";

const COVER_FALLBACK = 72;
const MAX_EVENT_ICONS = 5;

// How many people are going: an icon and the count.
function GoingCount({ count }: { count: number }) {
  return (
    <View className="shrink-0 flex-row items-center gap-[4px]">
      <Ionicons name="people-outline" size={16} color={colors.muted} />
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
function DetailItem({
  icon,
  text,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  text: string;
}) {
  return (
    <View className="flex-1 flex-row items-center gap-[8px]">
      <Ionicons name={icon} size={16} color={colors.muted} />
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
    item.name,
    statusLabel(item.status),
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
            <StatusChip status={item.status} />
            <GoingCount count={item.goingCount} />
          </View>
          <Text
            numberOfLines={2}
            className="mt-[8px] font-heading text-[20px] leading-[26px] text-ink"
          >
            {item.name}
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
