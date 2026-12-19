import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import type { DatesValue } from "./dates-model";

// Small pieces shared by the Cubemeet screens: the Create flow (Review), the Created screen, the
// Cubemeet page and the Leave dialog.

// Plain color strings (icons and styles need them): the `primary` token and the header navy.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";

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
          <Ionicons name={icon} size={22} color={PRIMARY} />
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

// A fully rounded button. "primary" is the gradient pill of the sheets, "tonal" a pale blue pill.
// It can show a spinner next to its label while loading. Not the shared Button (that one has 8 px
// corners and hides its label while loading).
export function PillButton({
  label,
  onPress,
  variant,
  icon,
  loading = false,
  disabled = false,
  grow = false,
}: {
  label: string;
  onPress: () => void;
  variant: "primary" | "tonal";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  grow?: boolean;
}) {
  const primary = variant === "primary";
  const color = primary ? "#FFFFFF" : PRIMARY;
  const inactive = loading || disabled;
  const content = (
    <View className="flex-row items-center justify-center gap-2">
      {loading ? (
        <ActivityIndicator color={color} />
      ) : icon ? (
        <Ionicons name={icon} size={20} color={color} />
      ) : null}
      <Text className="font-body-medium text-base" style={{ color }}>
        {label}
      </Text>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={inactive ? undefined : onPress}
      className="active:opacity-90"
      style={{
        borderRadius: 999,
        overflow: "hidden",
        flex: grow ? 1 : undefined,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {primary ? (
        <LinearGradient
          colors={[NAVY, "#2F5FE0"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          className="bg-primary/10"
          style={{
            minHeight: 48,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}
