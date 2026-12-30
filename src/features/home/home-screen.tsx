import { router, useNavigation } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { Brand, GlassPill, LogInPill, PillButton } from "@/features/cubemeets/live/live-header";
import { MeetRow } from "@/features/cubemeets/meet-row";
import { openMeet, useJoin } from "@/features/cubemeets/use-join";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";
import { colors } from "@/theme/colors";

import type { HomeMeet } from "./home-api";
import { LiveRow, WaitingCard } from "./home-rows";
import { HomeStage } from "./home-stage";
import { LatelyCards } from "./lately-cards";
import { MetPeople } from "./met-people";
import { PeopleCube } from "./people-cube";
import { useHome } from "./use-home";

const LIVE_ROWS = 3;

function HomePill() {
  const { unreadCount } = useUnreadNotifications();
  return (
    <GlassPill>
      <PillButton
        icon="plus"
        size={22}
        label="Make a Cubemeet"
        onPress={() => router.push("/create-cubemeet")}
      />
      <View>
        <PillButton
          icon="bell"
          size={23}
          label={unreadCount > 0 ? "Notifications, " + unreadCount + " unread" : "Notifications"}
          onPress={() => router.push("/notifications")}
        />
        {unreadCount > 0 ? (
          <View
            pointerEvents="none"
            className="absolute left-6 top-1 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-live px-1"
          >
            <Text allowFontScaling={false} className="type-label-mark text-navy">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        ) : null}
      </View>
    </GlassPill>
  );
}

function openRound(id: string, event: string, round: string, open?: "me" | "advance") {
  router.push({ pathname: "/cubemeet", params: { id, event, round, ...(open ? { open } : {}) } });
}

// Home: the one Cubemeet that matters now, with its people on the cube, and below it what else needs
// you or is going on. Without an account there is nothing about people.
export function HomeScreen() {
  const { session, isLoading } = useSession();
  const navigation = useNavigation();
  const userId = session?.user.id ?? null;
  const visitor = session === null;
  const { data, failed, joinedId, refresh, afterJoin } = useHome(userId, !isLoading);
  const join = useJoin({ visitor, onChanged: afterJoin });
  const pull = usePullRefresh(refresh);

  const outOfDate = failed && data !== null;
  const empty =
    data !== null &&
    data.waiting.length === 0 &&
    data.live.length === 0 &&
    data.lately.length === 0 &&
    data.met.length === 0 &&
    data.coming.length === 0;
  // Nothing to put on a white sheet, so there is none.
  const bare = empty && !outOfDate;

  useEffect(() => {
    // The floating pill then stands on blue (`(tabs)/_layout`).
    navigation.setOptions({ tabBarStyle: bare ? { backgroundColor: colors.primary } : undefined });
  }, [bare, navigation]);

  const enter = (meet: HomeMeet, open: boolean) => {
    if (meet.myRound) {
      openRound(meet.id, meet.myRound.event, meet.myRound.id, open ? "me" : undefined);
    } else openMeet(meet.id);
  };

  const toolbar = (
    <Toolbar
      on="stage"
      left={<Brand />}
      right={isLoading ? undefined : visitor ? <LogInPill /> : <HomePill />}
    />
  );

  return (
    <Page
      tab
      bare={bare}
      stage={
        <Stage fill={bare} toolbar={toolbar}>
          {data === null ? (
            <View className="items-center pb-7 pt-[17px]">
              <PeopleCube height={200} people={[]} middle="person" />
            </View>
          ) : (
            <HomeStage
              data={data}
              joinedId={joinedId}
              bare={bare}
              visitor={visitor}
              actions={{
                busy: data.stage !== null && join.busyId === data.stage.id,
                onJoin: (meet) => void join.join(meet),
                onOpen: (meet) => openMeet(meet.id),
                onRound: enter,
                onHost: () => router.push(visitor ? "/login" : "/create-cubemeet"),
                onFindPeople: () => router.push("/friends"),
              }}
            />
          )}
        </Stage>
      }
      outOfDate={outOfDate}
      {...pull}
    >
      {data !== null ? (
        <View className="gap-8">
          {data.met.length > 0 ? (
            <View>
              <SectionHeading title="People you met" />
              <MetPeople key={data.stage?.id} people={data.met} />
            </View>
          ) : null}
          {data.waiting.length > 0 ? (
            <View>
              <SectionHeading title="Waiting for you" />
              <View className="gap-2.5">
                {data.waiting.map((item) => (
                  <WaitingCard
                    key={item.roundId}
                    item={item}
                    here={item.cubemeetId === data.stage?.id}
                    onStart={() => openRound(item.cubemeetId, item.event, item.roundId, "advance")}
                  />
                ))}
              </View>
            </View>
          ) : null}
          {data.live.length > 0 ? (
            <View>
              <SectionHeading
                title="Also live"
                onPress={
                  data.live.length > LIVE_ROWS ? () => router.navigate("/cubemeets") : undefined
                }
              />
              {data.live.slice(0, LIVE_ROWS).map((meet, index, shown) => (
                <LiveRow
                  key={meet.id}
                  meet={meet}
                  myName={data.myName}
                  joining={join.busyId === meet.id}
                  last={index === shown.length - 1}
                  onOpen={() => openMeet(meet.id)}
                  onJoin={() => void join.join(meet)}
                  onEnter={() => enter(meet, true)}
                />
              ))}
            </View>
          ) : null}
          {data.lately.length > 0 ? (
            <View>
              <SectionHeading title="Lately" />
              <LatelyCards
                cards={data.lately}
                myId={userId}
                joiningId={join.busyId}
                onOpen={openMeet}
                onJoin={(card) => void join.join({ id: card.meetId, status: "upcoming" })}
              />
            </View>
          ) : null}
          {data.coming.length > 0 ? (
            <View>
              <SectionHeading title="Coming up" onPress={() => router.navigate("/cubemeets")} />
              <View className="-mx-5 -mt-2">
                {data.coming.map((item, index) => (
                  <MeetRow
                    key={item.id}
                    item={item}
                    joining={join.busyId === item.id}
                    onOpen={() => openMeet(item.id)}
                    onJoin={() => void join.join(item)}
                    last={index === data.coming.length - 1}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : failed ? (
        <ErrorBlock title={"Couldn\u2019t load Home"} onRetry={() => void refresh()} />
      ) : (
        <LoadingRows label="Loading Home" />
      )}
      {join.overlays}
    </Page>
  );
}
