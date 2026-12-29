import { Image } from "expo-image";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { LoadMore } from "@/components/ui/load-more";
import { LogoMark } from "@/components/ui/logo-mark";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Title } from "@/components/ui/title";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { colors } from "@/theme/colors";

import type { ListedCubemeet } from "./list-cubemeets-api";
import { GlassPill, PillButton } from "./live/live-header";
import { MeetLine, MeetRow, spokenMeet } from "./meet-row";
import { useCubemeetsList } from "./use-cubemeets-list";
import { openMeet, useJoin } from "./use-join";
import { useMyDrafts } from "./use-my-drafts";

const CUBE = require("@/../assets/images/cube.png");

type Part = "coming" | "mine" | "finished";

const PARTS: { key: Part; label: string }[] = [
  { key: "coming", label: "Coming up" },
  { key: "mine", label: "Mine" },
  { key: "finished", label: "Finished" },
];

// On web the old tab bar floats over the top. Goes with it in step R7b.
const TAB_BAR_ROOM = Platform.OS === "web" ? 56 : 0;

const openSearch = () => router.push("/cubemeet-search");

// The cube beside the title. With a card under it, it is smaller and stands on the card; otherwise the
// white sheet covers its foot.
function ListCube({ small }: { small: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const size = small ? 150 : 200;
  return (
    <Image
      source={CUBE}
      contentFit="contain"
      style={{
        position: "absolute",
        right: (small ? -8 : -48) - Math.min(24, Math.max(0, 390 - width)),
        top: TAB_BAR_ROOM + Math.max(insets.top + 4, 16) + (small ? 20 : 30),
        width: size,
        height: size,
      }}
    />
  );
}

// The first one that is live, on the stage.
function LiveCard({ item }: { item: ListedCubemeet }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenMeet(item)}
      onPress={() => openMeet(item.id)}
      className="mx-5 mb-6 mt-4 flex-row items-center gap-3 rounded-card border border-on-primary/20 bg-primary px-[18px] pb-4 pt-3.5 active:bg-primary-pressed"
    >
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-[3px] bg-live" />
          <Text className="type-label-control text-on-primary">Live now</Text>
        </View>
        <Text numberOfLines={2} className="type-heading-group text-on-primary">
          {item.name}
        </Text>
        <MeetLine item={item} onStage />
      </View>
      <Icon name="next" size={18} color={colors.onPrimary} />
    </Pressable>
  );
}

function LogInPill() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/login")}
      className="h-[46px] items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/15 px-5 active:bg-on-primary/30"
    >
      <Text maxFontSizeMultiplier={1.3} className="type-label-control text-on-primary">
        Log in
      </Text>
    </Pressable>
  );
}

// The Cubemeets tab: what is coming up, what is yours and what is finished. Without an account there is
// no Mine, and nothing about people.
export function CubemeetsScreen() {
  const { session, isLoading } = useSession();
  const visitor = session === null;
  const [part, setPart] = useState<Part>("coming");
  const drafts = useMyDrafts(!visitor);
  const draftCount = drafts.state.kind === "ready" ? drafts.state.items.length : 0;
  const list = useCubemeetsList(
    {
      status: part === "coming" ? "coming" : part === "finished" ? "concluded" : null,
      mine: part === "mine",
      communityId: null,
      search: "",
      visitor,
    },
    !isLoading,
  );
  const join = useJoin({ visitor, onChanged: list.refresh });
  const pull = usePullRefresh(() => Promise.all([list.refresh(), drafts.refresh()]));

  // Another part has other rows, so the old ones do not stay while it loads.
  const ready = list.view === "ready" && !list.stale;
  const live = ready && part === "coming" && list.items[0]?.status === "ongoing";
  const rows = !ready ? [] : live ? list.items.slice(1) : list.items;

  let empty: ReactNode = null;
  if (list.view === "error") {
    empty = <ErrorBlock title={"Couldn\u2019t load Cubemeets"} onRetry={list.retry} />;
  } else if (!ready) {
    empty = <LoadingRows label="Loading Cubemeets" />;
  } else if (rows.length > 0) {
    empty = null;
  } else if (part === "coming") {
    empty = (
      <StateBlock
        art="first"
        title={live ? "Nothing else coming up" : "Nothing coming up yet"}
        line="New Cubemeets show up here."
      />
    );
  } else if (part === "mine") {
    empty = (
      <StateBlock
        art="first"
        title="None of yours yet"
        line="Cubemeets you join or run show up here."
        action={{ label: "Find a Cubemeet", onPress: () => setPart("coming") }}
      />
    );
  } else {
    empty = <StateBlock art="first" title="None finished yet" line="Their results show up here." />;
  }

  return (
    <Page
      stage={
        <Stage
          toolbar={
            <View style={{ paddingTop: TAB_BAR_ROOM }}>
              <Toolbar
                on="stage"
                left={
                  <View className="-ml-[7px] flex-row items-center gap-1">
                    <LogoMark size={42} on="blue" />
                    <Text
                      maxFontSizeMultiplier={1.2}
                      className="type-brand-wordmark text-on-primary"
                    >
                      CubeMeet
                    </Text>
                  </View>
                }
                right={
                  isLoading ? undefined : visitor ? (
                    <View className="flex-row gap-2">
                      <RoundButton
                        icon="search"
                        kind="glass"
                        label="Search Cubemeets"
                        onPress={openSearch}
                      />
                      <LogInPill />
                    </View>
                  ) : (
                    <GlassPill>
                      <PillButton
                        icon="search"
                        size={22}
                        label="Search Cubemeets"
                        onPress={openSearch}
                      />
                      <PillButton
                        icon="plus"
                        size={22}
                        label="Make a Cubemeet"
                        onPress={() => router.push("/create-cubemeet")}
                      />
                    </GlassPill>
                  )
                }
              />
            </View>
          }
          art={<ListCube small={live} />}
        >
          <View className={"px-5 pt-[26px]" + (live ? "" : " pb-4")}>
            <Title
              kind="stage"
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              className="text-on-primary"
            >
              Cubemeets
            </Title>
          </View>
          {live ? <LiveCard item={list.items[0]} /> : null}
        </Stage>
      }
      outOfDate={list.outOfDate}
      {...pull}
      list={{
        items: rows,
        keyOf: (item) => item.id,
        row: (item, index) => (
          <MeetRow
            item={item}
            joining={join.busyId === item.id}
            onOpen={() => openMeet(item.id)}
            onJoin={() => void join.join(item)}
            last={index === rows.length - 1}
          />
        ),
        end:
          ready && list.hasMore ? (
            <LoadMore state={list.moreState} onPress={list.loadMore} />
          ) : undefined,
      }}
    >
      <SegmentedControl
        options={visitor ? PARTS.filter(({ key }) => key !== "mine") : PARTS}
        value={part}
        onChange={setPart}
      />
      <View className="h-2.5" />
      {part === "mine" && draftCount > 0 ? (
        <ListRow
          icon="pencil"
          title="Drafts"
          value={String(draftCount)}
          onPress={() => router.push("/your-drafts")}
          last={rows.length === 0}
        />
      ) : null}
      {empty}
      {join.overlays}
    </Page>
  );
}
