import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";
import { LoadMore } from "@/components/ui/load-more";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock } from "@/components/ui/state-block";
import { StatusChip, statusLabel } from "@/components/ui/status-chip";
import { useCubemeetsList } from "@/features/cubemeets/use-cubemeets-list";
import { colors } from "@/theme/colors";

const FIRST_ROWS = 3;

// The Cubemeets of one community: Ongoing first, then Upcoming, then Concluded. The first three
// show, the rest open on request.
export function CommunityCubemeets({ communityId }: { communityId: string }) {
  const [all, setAll] = useState(false);
  const list = useCubemeetsList({ status: null, mine: false, communityId, search: "" });
  const shown = all ? list.items : list.items.slice(0, FIRST_ROWS);

  return (
    <View>
      <SectionHeading icon="cube" title="Cubemeets" />
      {list.view === "loading" ? (
        <RowSkeleton label="Loading Cubemeets" rows={2} />
      ) : list.view === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load Cubemeets"} onRetry={list.retry} />
      ) : list.items.length === 0 ? (
        <Card padded>
          <Text className="font-body text-base text-gray-600">No Cubemeets yet.</Text>
        </Card>
      ) : (
        <Card>
          {shown.map((item, index) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={[item.name, statusLabel(item.status), item.dateLabel]
                .filter(Boolean)
                .join(", ")}
              onPress={() => router.push({ pathname: "/cubemeet", params: { id: item.id } })}
              className={
                "min-h-[64px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5" +
                rowDivider(index === 0)
              }
            >
              <View className="flex-1">
                <Text numberOfLines={2} className="font-body-medium text-base text-ink">
                  {item.name}
                </Text>
                {item.dateLabel ? (
                  <Text className="font-body text-sm text-gray-600">{item.dateLabel}</Text>
                ) : null}
              </View>
              <StatusChip status={item.status} />
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
          ))}
          {!all && list.items.length > FIRST_ROWS ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setAll(true)}
              className="min-h-[52px] items-center justify-center border-t border-ink/[0.08] active:bg-ink/5"
            >
              <Text className="font-body-medium text-base text-primary">Show all</Text>
            </Pressable>
          ) : null}
        </Card>
      )}
      {all && list.hasMore ? <LoadMore state={list.moreState} onPress={list.loadMore} /> : null}
    </View>
  );
}
