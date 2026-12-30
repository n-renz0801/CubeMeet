import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { formatTime } from "@/features/cubemeets/round-results-api";
import { openMeet } from "@/features/cubemeets/use-join";
import type {
  PersonalRecord,
  ProfileRecordsData,
  RecordDetail,
} from "@/features/records/records-api";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

type Kind = "single" | "average";

const KINDS = [
  { key: "single", label: "Single" },
  { key: "average", label: "Average" },
] as const;

function RecordRow({
  event,
  detail,
  communities,
  last,
}: {
  event: PersonalRecord;
  detail: RecordDetail;
  // Where this time is also the record of a community.
  communities: { id: string; name: string }[];
  last: boolean;
}) {
  const time = formatTime(detail.valueCs);
  const crowned = communities.length > 0;
  const spoken = [
    event.name,
    time,
    detail.cubemeetName,
    crowned ? "community record of " + communities.map(({ name }) => name).join(" and ") : "",
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken.filter(Boolean).join(", ")}
      accessibilityHint="Opens the Cubemeet"
      onPress={() => openMeet(detail.cubemeetId)}
    >
      {({ pressed }) => (
        <View className="min-h-[72px] flex-row items-center gap-3.5 py-3.5">
          {pressed ? (
            <View className="absolute -left-3.5 -right-3.5 bottom-0 top-0 rounded-tile bg-tint" />
          ) : null}
          <View className="w-[30px] items-center">
            <EventIcon code={event.code} size={30} color={colors.primary} hidden />
          </View>
          <View className="flex-1 gap-px">
            <Text numberOfLines={1} className="type-body-name text-ink">
              {event.name}
            </Text>
            <Text numberOfLines={1} className="type-body-small text-muted">
              {detail.cubemeetName}
            </Text>
            {communities.map(({ id, name }) => (
              <View key={id} className="flex-row items-center gap-1.5 pt-px">
                <Icon name="crown" size={15} color={colors.primary} />
                <Text numberOfLines={1} className="type-label-control shrink text-primary">
                  {name}
                </Text>
              </View>
            ))}
          </View>
          <Text
            maxFontSizeMultiplier={1.2}
            style={TABULAR}
            className={"type-time-mine " + (crowned ? "text-primary" : "text-ink")}
          >
            {time}
          </Text>
          {last ? null : <View className="absolute bottom-0 left-11 right-0 h-px bg-line" />}
        </View>
      )}
    </Pressable>
  );
}

// The best single and average of every event, and where each was set.
export function RecordsPart({ records }: { records: ProfileRecordsData }) {
  const [kind, setKind] = useState<Kind>("single");
  const rows = records.personal.flatMap((event) => {
    const detail = event[kind];
    return detail ? [{ event, detail }] : [];
  });
  return (
    <View>
      <SegmentedControl options={KINDS} value={kind} onChange={setKind} />
      <View className="pt-2">
        {rows.map(({ event, detail }, index) => (
          <RecordRow
            key={event.code}
            event={event}
            detail={detail}
            communities={records.community
              .filter((record) => record.code === event.code && record.type === kind)
              .map(({ communityId, communityName }) => ({ id: communityId, name: communityName }))}
            last={index === rows.length - 1}
          />
        ))}
        {rows.length === 0 ? (
          <Text className="type-body-regular py-9 text-center text-muted">
            {kind === "average" ? "No averages yet" : "No singles yet"}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
