import { useState } from "react";
import { Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { LoadMore } from "@/components/ui/load-more";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock } from "@/components/ui/state-block";
import { MeetRow } from "@/features/cubemeets/meet-row";
import type { useCubemeetsList } from "@/features/cubemeets/use-cubemeets-list";
import { openMeet, type useJoin } from "@/features/cubemeets/use-join";

const FIRST_ROWS = 3;

// The Cubemeets of one community: live first, then coming up, then finished. The first three show, the
// rest on request. The page owns the list and the joining.
export function CommunityCubemeets({
  list,
  join,
}: {
  list: ReturnType<typeof useCubemeetsList>;
  join: ReturnType<typeof useJoin>;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? list.items : list.items.slice(0, FIRST_ROWS);

  return (
    <View>
      <SectionHeading title="Cubemeets" />
      {list.view === "loading" ? (
        <LoadingRows label="Loading Cubemeets" rows={2} />
      ) : list.view === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load Cubemeets"} onRetry={list.retry} />
      ) : shown.length === 0 ? (
        <Text className="type-body-regular text-muted">None yet.</Text>
      ) : (
        <Arrive>
          <View className="-mx-5 -mt-2">
            {shown.map((item, index) => (
              <MeetRow
                key={item.id}
                item={item}
                joining={join.busyId === item.id}
                onOpen={() => openMeet(item.id)}
                onJoin={() => void join.join(item)}
                last={index === shown.length - 1}
              />
            ))}
          </View>
        </Arrive>
      )}
      {!all && list.items.length > FIRST_ROWS ? (
        <View className="items-start">
          <Button
            label="Show all"
            variant="tonal"
            accessibilityLabel="Show all Cubemeets"
            onPress={() => setAll(true)}
          />
        </View>
      ) : null}
      {all && list.hasMore ? <LoadMore state={list.moreState} onPress={list.loadMore} /> : null}
    </View>
  );
}
