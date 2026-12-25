import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { SectionHeading } from "@/components/ui/section-heading";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { colors } from "@/theme/colors";

import { fetchCommunityRecords, formatRecordTime, type CommunityHolder } from "./records-api";

const TABULAR = { fontVariant: ["tabular-nums" as const] };
const FAILED_MESSAGE = "We couldn't load community records. Check your connection and try again.";

type LoadState =
  { kind: "loading" } | { kind: "ready"; records: CommunityHolder[] } | { kind: "error" };

type CommunityRecordsProps = {
  communityId: string;
  // Changes whenever the community page reloads.
  reloadKey: number;
};

// The current records of one community (PRD 10.4). A failed reload keeps what is already shown.
export function CommunityRecords({ communityId, reloadKey }: CommunityRecordsProps) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCommunityRecords(communityId).then((records) => {
      if (!active) return;
      setState((current) => {
        if (records) return { kind: "ready", records };
        return current.kind === "ready" ? current : { kind: "error" };
      });
    });
    return () => {
      active = false;
    };
  }, [communityId, reloadKey, retries]);

  function retry() {
    setState({ kind: "loading" });
    setRetries((n) => n + 1);
  }

  let body;
  if (state.kind === "loading") {
    body = (
      <View
        accessible
        accessibilityLabel="Loading community records"
        accessibilityLiveRegion="polite"
        style={CARD_SHADOW}
        className="h-[88px] rounded-2xl bg-card"
      />
    );
  } else if (state.kind === "error") {
    body = (
      <View>
        <FormError message={FAILED_MESSAGE} />
        <Pressable
          accessibilityRole="link"
          onPress={retry}
          className="min-h-[44px] justify-center self-start"
        >
          <Text className="font-body-semibold text-sm text-primary underline">Try again</Text>
        </Pressable>
      </View>
    );
  } else {
    body = (
      <View style={CARD_SHADOW} className="rounded-2xl bg-card">
        {state.records.length === 0 ? (
          <Text className="px-4 py-5 text-center font-body text-base text-muted">
            No records yet. They count after a Cubemeet is concluded.
          </Text>
        ) : (
          state.records.map((record, index) => (
            <HolderRow
              key={`${record.code}-${record.type}-${record.profileId}`}
              record={record}
              isFirst={index === 0}
            />
          ))
        )}
      </View>
    );
  }

  return (
    <View>
      <SectionHeading icon="ribbon" title="Community records" />
      {body}
    </View>
  );
}

// One holder of one record. A tap opens the Cubemeet where it was set.
function HolderRow({ record, isFirst }: { record: CommunityHolder; isFirst: boolean }) {
  const time = formatRecordTime(record.valueCs);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${record.eventName} ${record.type}, ${time}, ${record.holderName}`}
      accessibilityHint="Opens the Cubemeet"
      onPress={() => router.push({ pathname: "/cubemeet", params: { id: record.cubemeetId } })}
      className="min-h-[60px] flex-row items-center gap-3 px-4 py-2 active:opacity-70"
      style={isFirst ? undefined : { borderTopWidth: 1, borderTopColor: colors.line }}
    >
      <EventIcon code={record.code} size={20} hidden />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {record.eventName} {record.type}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-muted">
          {record.holderName}
        </Text>
      </View>
      <Text style={TABULAR} className="font-body-semibold text-base text-ink">
        {time}
      </Text>
    </Pressable>
  );
}
