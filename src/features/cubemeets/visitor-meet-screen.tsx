import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import { EventTile, EventTiles } from "./event-tile";
import { LiveTitle, MeetTitle, StageCube } from "./live/live-header";
import { fetchPublicCubemeet, type PublicCubemeetState } from "./public-cubemeet-api";

// The page of a Cubemeet without an account: what, when and where, never who or how many. "Count me in"
// asks to log in; logging in comes back here, and the route then shows the full page.
export function VisitorMeetScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<PublicCubemeetState>({ kind: "loading" });
  const [outOfDate, setOutOfDate] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicCubemeet(cubemeetId).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId]);

  const refresh = useCallback(async () => {
    const next = await fetchPublicCubemeet(cubemeetId);
    setOutOfDate(next.kind === "error");
    setState((old) => (next.kind === "error" && old.kind === "ready" ? old : next));
  }, [cubemeetId]);
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);

  const back = () => goBackOr("/cubemeets");

  if (state.kind !== "ready") {
    return (
      <Page toolbar={<Toolbar onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading this Cubemeet" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock
            title={"Couldn\u2019t load this Cubemeet"}
            onRetry={() => {
              setState({ kind: "loading" });
              void refresh();
            }}
          />
        ) : null}
        {state.kind === "notFound" ? <NotAvailable onBack={back} /> : null}
      </Page>
    );
  }

  const { cubemeet } = state;
  const about = cubemeet.description.trim();

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage toolbar={<Toolbar on="stage" onBack={back} />} art={<StageCube top={insets.top} />}>
          {cubemeet.status === "ongoing" ? (
            <View className="pb-7">
              <LiveTitle name={cubemeet.name} kind={cubemeet.kind} location={cubemeet.location} />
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
