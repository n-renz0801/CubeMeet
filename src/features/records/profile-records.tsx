import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { EventIcon } from "@/features/cubemeets/event-icon";

import {
  RECORDS_FAILED_MESSAGE,
  fetchProfileRecords,
  formatRecordDate,
  formatRecordTime,
  type CommunityRecord,
  type PersonalRecord,
  type ProfileRecordsData,
  type RecordDetail,
} from "./records-api";

// Plain color strings (Ionicons needs one). `primary` token and gray-600.
const PRIMARY = "#2457F5";
const MUTED = "#4B5563";
const DIVIDER = "rgba(21,26,36,0.08)";
const TABULAR = { fontVariant: ["tabular-nums" as const] };

type LoadState =
  { kind: "loading" } | { kind: "ready"; data: ProfileRecordsData } | { kind: "error" };

// Statistics, personal records and community records of one profile (PRD 10.3 to 10.5). Reloads
// when the screen comes into focus; a failed reload keeps what is already shown.
export function ProfileRecords({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(
    (isActive: () => boolean) => {
      fetchProfileRecords(userId).then((data) => {
        if (!isActive()) return;
        setState((current) => {
          if (data) return { kind: "ready", data };
          return current.kind === "ready" ? current : { kind: "error" };
        });
      });
    },
    [userId],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  function retry() {
    setState({ kind: "loading" });
    load(() => true);
  }

  if (state.kind === "loading") {
    return (
      <View
        accessible
        accessibilityLabel="Loading statistics and records"
        accessibilityLiveRegion="polite"
        style={CARD_SHADOW}
        className="mt-8 h-[88px] rounded-2xl bg-card"
      />
    );
  }

  if (state.kind === "error") {
    return (
      <View className="mt-8">
        <FormError message={RECORDS_FAILED_MESSAGE} />
        <Pressable
          accessibilityRole="link"
          onPress={retry}
          className="min-h-[44px] justify-center self-start"
        >
          <Text className="font-body-semibold text-sm text-primary underline">Try again</Text>
        </Pressable>
      </View>
    );
  }

  const { statistics, personal, community } = state.data;
  const figures = [
    { label: "Cubemeets", value: statistics.cubemeets },
    { label: "Events", value: statistics.events },
    { label: "Rounds", value: statistics.rounds },
    { label: "Solves", value: statistics.solves },
  ];

  return (
    <View>
      <SectionHeading icon="stats-chart" title="Statistics" />
      <View style={CARD_SHADOW} className="flex-row rounded-2xl bg-card px-2 py-4">
        {figures.map((figure) => (
          <View
            key={figure.label}
            accessible
            accessibilityLabel={`${figure.label}: ${figure.value}`}
            className="flex-1 items-center"
          >
            <Text style={TABULAR} className="font-heading-extrabold text-2xl text-ink">
              {figure.value}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className="font-body text-sm text-gray-600"
            >
              {figure.label}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeading icon="trophy" title="Personal records" />
      <View style={CARD_SHADOW} className="rounded-2xl bg-card">
        {personal.length === 0 ? (
          <Text className="px-4 py-5 text-center font-body text-base text-gray-600">
            No records yet. They count after a Cubemeet is concluded.
          </Text>
        ) : (
          <View>
            <View className="flex-row items-center gap-3 px-4 pt-3">
              <Text className="flex-1 font-body text-sm text-gray-600">Event</Text>
              <Text className="w-[72px] text-right font-body text-sm text-gray-600">Single</Text>
              <Text className="w-[72px] text-right font-body text-sm text-gray-600">Average</Text>
              <View className="w-4" />
            </View>
            {personal.map((record, index) => (
              <PersonalRow key={record.code} record={record} isFirst={index === 0} />
            ))}
          </View>
        )}
      </View>

      {community.length > 0 ? (
        <View>
          <SectionHeading icon="ribbon" title="Community records" count={community.length} />
          <View style={CARD_SHADOW} className="rounded-2xl bg-card">
            {community.map((record, index) => (
              <CommunityRow
                key={`${record.communityId}-${record.code}-${record.type}`}
                record={record}
                isFirst={index === 0}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function SectionHeading({
  icon,
  title,
  count,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  count?: number;
}) {
  return (
    <View className="mb-3 mt-8 flex-row items-center gap-2 px-1">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
      {count !== undefined ? (
        <Text
          accessibilityLabel={count + " in total"}
          className="font-body-semibold text-base text-gray-600"
        >
          {count}
        </Text>
      ) : null}
    </View>
  );
}

// One event. A tap shows where and when each record was set.
function PersonalRow({ record, isFirst }: { record: PersonalRecord; isFirst: boolean }) {
  const [open, setOpen] = useState(false);
  const single = record.single ? formatRecordTime(record.single.valueCs) : null;
  const average = record.average ? formatRecordTime(record.average.valueCs) : null;

  return (
    <View style={isFirst ? undefined : { borderTopWidth: 1, borderTopColor: DIVIDER }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${record.name}, single ${single ?? "none"}, average ${average ?? "none"}`}
        onPress={() => setOpen((value) => !value)}
        className="min-h-[52px] flex-row items-center gap-3 px-4 py-2 active:opacity-70"
      >
        <View className="flex-1 flex-row items-center gap-2">
          <EventIcon code={record.code} size={20} hidden />
          <Text numberOfLines={2} className="shrink font-body-medium text-base text-ink">
            {record.name}
          </Text>
        </View>
        <Text style={TABULAR} className="w-[72px] text-right font-body-semibold text-base text-ink">
          {single ?? "\u2013"}
        </Text>
        <Text style={TABULAR} className="w-[72px] text-right font-body-semibold text-base text-ink">
          {average ?? "\u2013"}
        </Text>
        <View className="w-4 items-center">
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={MUTED} />
        </View>
      </Pressable>
      {open ? (
        <View className="px-4 pb-2">
          {record.single ? <RecordLink label="Single" detail={record.single} /> : null}
          {record.average ? <RecordLink label="Average" detail={record.average} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function RecordLink({ label, detail }: { label: string; detail: RecordDetail }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens the Cubemeet"
      onPress={() => router.push({ pathname: "/cubemeet", params: { id: detail.cubemeetId } })}
      className="min-h-[44px] flex-row items-center gap-3 rounded-[10px] bg-surface px-3 py-2 active:opacity-70 mb-2"
    >
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-sm text-ink">
          {label}: {detail.cubemeetName}
        </Text>
        <Text className="font-body text-sm text-gray-600">
          Round {detail.roundNumber}, {formatRecordDate(detail.achievedAt)}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={MUTED} />
    </Pressable>
  );
}

function CommunityRow({ record, isFirst }: { record: CommunityRecord; isFirst: boolean }) {
  const type = record.type === "average" ? "average" : "single";
  const time = formatRecordTime(record.valueCs);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${record.communityName}, ${record.eventName} ${type}, ${time}`}
      accessibilityHint="Opens the community"
      onPress={() =>
        router.push({ pathname: "/communities/[id]", params: { id: record.communityId } })
      }
      className="min-h-[60px] flex-row items-center gap-3 px-4 py-2 active:opacity-70"
      style={isFirst ? undefined : { borderTopWidth: 1, borderTopColor: DIVIDER }}
    >
      <EventIcon code={record.code} size={20} hidden />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {record.communityName}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {record.eventName} {type}
        </Text>
      </View>
      <Text style={TABULAR} className="font-body-semibold text-base text-ink">
        {time}
      </Text>
    </Pressable>
  );
}
