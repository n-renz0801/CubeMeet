import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";

import { colors } from "@/theme/colors";

import type { DatesValue } from "./dates-model";

// Small pieces shared by the create flow and the Cubemeet page.

type IconName = ComponentProps<typeof Ionicons>["name"];

// The little calendar tile of a set date: the start month over the start day.
export type DateTile = { month: string; day: string };

export function dateTileOf(value: DatesValue): DateTile | null {
  const date = value.startDate ?? value.endDate;
  if (!date) return null;
  const noon = Date.UTC(date.y, date.m - 1, date.d, 12);
  return {
    month: new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(noon),
    day: String(date.d),
  };
}

// One row of a card: a 48 px tile (a calendar tile or an icon), the main line and a muted detail.
export function InfoRow({
  icon,
  tile,
  main,
  detail,
  muted = false,
}: {
  icon: IconName;
  tile?: DateTile | null;
  main: string;
  detail?: string | null;
  muted?: boolean;
}) {
  return (
    <View className="min-h-[56px] flex-row items-center gap-3 py-3">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-12 w-12 items-center justify-center rounded-[11px] bg-primary/10"
      >
        {tile ? (
          <>
            <Text className="font-body-medium text-xs leading-4 text-primary">{tile.month}</Text>
            <Text className="font-heading-extrabold text-xl leading-6 text-primary">
              {tile.day}
            </Text>
          </>
        ) : (
          <Ionicons name={icon} size={22} color={colors.primary} />
        )}
      </View>
      <View className="flex-1">
        <Text
          numberOfLines={2}
          className={
            muted ? "font-body text-base text-gray-600" : "font-body-medium text-base text-ink"
          }
        >
          {main}
        </Text>
        {detail ? (
          <Text numberOfLines={2} className="font-body text-sm text-gray-600">
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function Hairline() {
  return <View className="ml-[60px] h-px bg-ink/10" />;
}
