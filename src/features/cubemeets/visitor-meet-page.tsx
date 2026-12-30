import { router } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import { EventTile, EventTiles } from "./event-tile";
import { LiveTitle, MeetTitle, StageCube } from "./live/live-header";
import type { PublicCubemeet } from "./public-cubemeet-api";

// The page of a Cubemeet without an account: what, when and where, never who or how many. "Count me in"
// asks to log in; logging in comes back here, and the route then shows the full page. A private one is
// only seen through its link.
export function VisitorMeetPage({
  cubemeet,
  outOfDate,
  onRefresh,
  onBack,
}: {
  cubemeet: PublicCubemeet;
  outOfDate: boolean;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pull = usePullRefresh(onRefresh);
  const about = cubemeet.description.trim();

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage
          toolbar={<Toolbar on="stage" onBack={onBack} />}
          art={<StageCube top={insets.top} />}
        >
          {cubemeet.status === "ongoing" ? (
            <View className="pb-7">
              <LiveTitle {...cubemeet} />
            </View>
          ) : (
            <MeetTitle name={cubemeet.name} cubemeet={cubemeet} />
          )}
        </Stage>
      }
      footer={
        cubemeet.status === "concluded" ? undefined : cubemeet.canJoin ? (
          <Button label="Count me in" onPress={() => router.push("/login")} />
        ) : (
          <Button label="Registration closed" large disabled onPress={() => undefined} />
        )
      }
      outOfDate={outOfDate}
      {...pull}
    >
      <View className="gap-7">
        {cubemeet.live.length > 0 ? (
          <View>
            <SectionHeading title="Live now" />
            {cubemeet.live.map(({ code, name, round }, index) => (
              <ListRow
                key={code + round}
                symbol={<EventIcon code={code} size={24} color={colors.primary} hidden />}
                title={name}
                value={round}
                last={index === cubemeet.live.length - 1}
              />
            ))}
          </View>
        ) : null}
        <View>
          <SectionHeading title="Events" />
          {cubemeet.events.length === 0 ? (
            <Text className="type-body-regular text-muted">
              {cubemeet.status === "concluded" ? "There were no events." : "No events yet."}
            </Text>
          ) : (
            <EventTiles>
              {cubemeet.events.map((event, index) => (
                <EventTile key={event.code} event={{ ...event, sortOrder: index }} on={false} />
              ))}
            </EventTiles>
          )}
        </View>
        {about !== "" ? (
          <View>
            <SectionHeading title="About" />
            <Text className="type-body-regular text-neutral">{about}</Text>
          </View>
        ) : null}
      </View>
    </Page>
  );
}
