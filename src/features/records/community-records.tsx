import { useCallback, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { UUID_PATTERN } from "@/features/communities/community-detail-api";
import { isCommunityMember } from "@/features/communities/community-people-api";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";
import { openMeet } from "@/features/cubemeets/use-join";
import { colors } from "@/theme/colors";

import { fetchCommunityRecords, formatRecordTime, type CommunityHolder } from "./records-api";

const TYPES = [
  { key: "single", label: "Single" },
  { key: "average", label: "Average" },
] as const;

// The app shows the records to members only.
async function load(
  communityId: string,
  userId: string,
): Promise<PageLoad<{ records: CommunityHolder[] }>> {
  if (!UUID_PATTERN.test(communityId)) return { kind: "notFound" };
  const [member, records] = await Promise.all([
    isCommunityMember(communityId, userId),
    fetchCommunityRecords(communityId),
  ]);
  if (member === false) return { kind: "notFound" };
  return member === null || records === null ? { kind: "error" } : { kind: "ready", records };
}

// The current records of one community (PRD 10.4), one row per event; people who tied each have a row.
// A row opens the Cubemeet where it was set.
export function CommunityRecordsScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => load(communityId, userId), [communityId, userId]),
  );
  const pull = usePullRefresh(refresh);
  const [type, setType] = useState<CommunityHolder["type"]>("single");
  const back = () => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } });
  const records = state.kind === "ready" ? state.records : [];
  const shown = records.filter((record) => record.type === type);

  return (
    <Page toolbar={<Toolbar title="Records" onBack={back} />} outOfDate={outOfDate} {...pull}>
      {state.kind === "loading" ? <LoadingRows label="Loading the records" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the records"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? (
        <NotAvailable onBack={back} backLabel="Back to the community" />
      ) : null}
      {records.length > 0 ? (
        <Arrive>
          <View className="mb-3">
            <SegmentedControl options={TYPES} value={type} onChange={setType} />
          </View>
        </Arrive>
      ) : null}
      {shown.length > 0 ? (
        <Arrive key={type} always>
          {shown.map((record, index) => (
            <ListRow
              key={record.code + record.profileId}
              symbol={<EventIcon code={record.code} size={24} color={colors.primary} hidden />}
              title={record.holderName}
              detail={record.eventName}
              value={formatRecordTime(record.valueCs)}
              onPress={() => openMeet(record.cubemeetId)}
              last={index === shown.length - 1}
            />
          ))}
        </Arrive>
      ) : null}
      {state.kind === "ready" && shown.length === 0 ? (
        <StateBlock
          art="first"
          title={
            records.length === 0
              ? "No records yet"
              : type === "single"
                ? "No singles yet"
                : "No averages yet"
          }
          line="Records count when a Cubemeet is finished."
        />
      ) : null}
    </Page>
  );
}
