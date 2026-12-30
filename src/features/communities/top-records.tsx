import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { ListRow } from "@/components/ui/list-row";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock } from "@/components/ui/state-block";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { openMeet } from "@/features/cubemeets/use-join";
import {
  fetchCommunityRecords,
  formatRecordTime,
  type CommunityHolder,
} from "@/features/records/records-api";
import { colors } from "@/theme/colors";

const ROWS = 3;

// One of each event first, so three rows say more than one event does.
function pickTop(records: CommunityHolder[]): CommunityHolder[] {
  const seen = new Set<string>();
  const firsts: CommunityHolder[] = [];
  const rest: CommunityHolder[] = [];
  for (const record of records) {
    (seen.has(record.code) ? rest : firsts).push(record);
    seen.add(record.code);
  }
  return [...firsts, ...rest].slice(0, ROWS);
}

// Three records of a community; the heading opens all of them. Nothing while there are none.
export function TopRecords({ communityId, reloads }: { communityId: string; reloads: number }) {
  const [records, setRecords] = useState<CommunityHolder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchCommunityRecords(communityId).then((result) => {
      if (!active) return;
      setFailed(result === null);
      if (result !== null) setRecords(result);
    });
    return () => {
      active = false;
    };
  }, [communityId, reloads, retries]);

  if (records === null) {
    return failed ? (
      <View>
        <SectionHeading title="Records" />
        <ErrorBlock
          title={"Couldn\u2019t load the records"}
          onRetry={() => setRetries((count) => count + 1)}
        />
      </View>
    ) : null;
  }
  if (records.length === 0) return null;

  const shown = pickTop(records);
  return (
    <View>
      <SectionHeading
        title="Records"
        onPress={() => router.push({ pathname: "/community-records", params: { id: communityId } })}
      />
      {shown.map((record, index) => (
        <ListRow
          key={record.code + record.type + record.profileId}
          symbol={<EventIcon code={record.code} size={24} color={colors.primary} hidden />}
          title={record.holderName}
          detail={record.eventName + " " + record.type}
          value={formatRecordTime(record.valueCs)}
          arrow={false}
          onPress={() => openMeet(record.cubemeetId)}
          last={index === shown.length - 1}
        />
      ))}
    </View>
  );
}
