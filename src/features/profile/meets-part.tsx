import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { KINDS, LabelsAndEvents } from "@/features/cubemeets/kind";
import { shortPlace } from "@/features/cubemeets/meet-row";
import { openMeet } from "@/features/cubemeets/use-join";
import { listDay } from "@/features/cubemeets/when-text";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import type { FinishedMeet } from "./times-api";

// The year over its Cubemeets, and how many there are.
export function YearHeading({
  year,
  count,
  first,
}: {
  year: number;
  count: number;
  first: boolean;
}) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={year + ", " + count + (count === 1 ? " Cubemeet" : " Cubemeets")}
      className={"min-h-[32px] flex-row items-start gap-2 px-5" + (first ? "" : " pt-[26px]")}
    >
      <Text style={TABULAR} className="type-heading-section flex-1 text-ink">
        {year}
      </Text>
      <Text style={TABULAR} className="type-label-control pt-1 text-muted">
        {count}
      </Text>
    </View>
  );
}

// A finished Cubemeet: its day, name, place, kind and the events the person joined.
export function FinishedRow({ meet, last }: { meet: FinishedMeet; last: boolean }) {
  const day = listDay(meet.dates, meet.location.type === "online", true);
  const place = shortPlace(meet.location);
  const names = meet.events.map(({ name }) => name).join(", ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        meet.name,
        KINDS[meet.kind].word,
        meet.isPrivate ? "private" : null,
        day?.spoken,
        place,
        names,
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={() => openMeet(meet.id)}
      className="px-5"
    >
      {({ pressed }) => (
        <View className="min-h-[94px] flex-row items-center gap-3.5 py-[13px]">
          {pressed ? (
            <View className="absolute -left-3.5 -right-3.5 bottom-0 top-0 rounded-tile bg-tint" />
          ) : null}
          <View className="min-w-[44px]">
            {day ? (
              <>
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={TABULAR}
                  className="type-number-date text-primary"
                >
                  {day.day}
                </Text>
                <Text maxFontSizeMultiplier={1.2} className="type-label-caption -mt-0.5 text-muted">
                  {day.month}
                </Text>
              </>
            ) : (
              // It never had a date.
              <Icon name="meets" size={24} color={colors.primary} />
            )}
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="type-body-name text-ink">
              {meet.name}
            </Text>
            {place ? (
              <Text numberOfLines={1} className="type-body-small mt-0.5 text-muted">
                {place}
              </Text>
            ) : null}
            <LabelsAndEvents
              kind={meet.kind}
              isPrivate={meet.isPrivate}
              codes={meet.events.map(({ code }) => code)}
            />
          </View>
          <Icon name="next" size={17} color={colors.primary} />
          {last ? null : (
            <View className="absolute bottom-0 right-0 h-px bg-line" style={{ left: 58 }} />
          )}
        </View>
      )}
    </Pressable>
  );
}
