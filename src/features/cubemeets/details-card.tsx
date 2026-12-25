import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/card";
import { colors } from "@/theme/colors";

import { Hairline, InfoRow, dateTileOf } from "./cubemeet-parts";
import type { CubemeetRecord } from "./cubemeets-api";
import { formatDatesRow, type DatesValue } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";
import { offsetLabel, offsetMinutes, wallToInstant } from "./time-zones";

const COPIED_MS = 2000;

// The original time zone as an offset, for example " (GMT+8)", read at the start moment.
function zoneSuffix(dates: DatesValue): string {
  const date = dates.startDate ?? dates.endDate;
  if (!date) return "";
  const time = dates.startTime ?? { h: 12, min: 0 };
  const moment = wallToInstant({ ...date, ...time }, dates.tzId);
  return " (" + offsetLabel(offsetMinutes(moment, dates.tzId)) + ")";
}

// The meeting link: a tap copies it.
function CopyRow({ link, children }: { link: string; children: React.ReactNode }) {
  const [note, setNote] = useState<"" | "Copied" | "Couldn\u2019t copy">("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    let next: typeof note = "Copied";
    try {
      await Clipboard.setStringAsync(link);
    } catch {
      next = "Couldn\u2019t copy";
    }
    setNote(next);
    AccessibilityInfo.announceForAccessibility(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), COPIED_MS);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Meeting link, " + link + ". Double tap to copy it."}
      onPress={() => void copy()}
      className="flex-row items-center active:opacity-80"
    >
      <View className="flex-1">{children}</View>
      {note ? (
        <Text className="font-body-medium text-sm text-primary">{note}</Text>
      ) : (
        <Ionicons name="copy" size={20} color={colors.primary} />
      )}
    </Pressable>
  );
}

// When, where and what: the first card of the Cubemeet page.
export function DetailsCard({ cubemeet }: { cubemeet: CubemeetRecord }) {
  const dates = formatDatesRow(cubemeet.dates);
  const { location } = cubemeet;
  const link = location.type === "online" ? location.link.trim() : "";
  const description = cubemeet.description.trim();
  const place = (
    <InfoRow
      icon={location.type === "online" ? "link" : "location"}
      main={location.type === "none" ? "No location yet" : formatLocation(location)}
      detail={locationDetail(location)}
      muted={location.type === "none"}
    />
  );

  return (
    <Card>
      <View className="px-4 py-1">
        {dates.detail !== null ? (
          <InfoRow
            icon="calendar"
            tile={dateTileOf(cubemeet.dates)}
            main={dates.title}
            detail={dates.detail + zoneSuffix(cubemeet.dates)}
          />
        ) : (
          <InfoRow icon="calendar" main="No dates yet" muted />
        )}
        <Hairline />
        {link !== "" ? <CopyRow link={link}>{place}</CopyRow> : place}
        {description !== "" ? (
          <Text className="border-t border-ink/10 py-3 font-body text-base leading-6 text-ink">
            {description}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
