import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Title } from "@/components/ui/title";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import {
  Brand,
  GlassPill,
  LogInPill,
  PillButton,
  TabCube,
} from "@/features/cubemeets/live/live-header";

import { CommunityRow } from "./community-row";
import { InvitationCards } from "./invitation-cards";
import { useCommunities } from "./use-communities";
import { openCommunity, useCommunityAnswers } from "./use-community-answers";

const startOne = () => router.push("/communities/new");

function CommunitiesStage({ right, children }: { right?: ReactNode; children?: ReactNode }) {
  return (
    <Stage
      toolbar={<Toolbar on="stage" left={<Brand />} right={right} />}
      art={<TabCube size={136} right={-26} drop={30} />}
    >
      <View className={"px-5 pt-[26px] " + (children ? "pb-5" : "pb-4")}>
        <Title
          kind="stage"
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          className="text-on-primary"
        >
          Communities
        </Title>
      </View>
      {children}
    </Stage>
  );
}

// The tab without an account, and until it is known whether there is one.
export function CommunitiesVisitor({ loading }: { loading: boolean }) {
  return (
    <Page tab stage={<CommunitiesStage right={loading ? undefined : <LogInPill />} />}>
      {loading ? (
        <LoadingRows label="Loading communities" />
      ) : (
        <StateBlock
          art="first"
          title="Log in to see communities"
          line="Join one, or start your own."
          action={{ label: "Create account", onPress: () => router.push("/sign-up") }}
        />
      )}
    </Page>
  );
}

// The Communities tab: invitations on top, the ones you are in, then all others.
export function CommunitiesScreen({ userId }: { userId: string }) {
  const { data, failed, outOfDate, refresh, retry } = useCommunities(userId);
  const { busy, join, answer, overlays } = useCommunityAnswers(refresh);
  const pull = usePullRefresh(refresh);

  const invitations = data?.invitations ?? [];
  const yours = data?.yours ?? [];
  const others = data?.others ?? [];
  const joiningId = busy?.kind === "join" ? busy.id : null;

  let body: ReactNode;
  if (data === null) {
    body = failed ? (
      <ErrorBlock title={"Couldn\u2019t load communities"} onRetry={retry} />
    ) : (
      <LoadingRows label="Loading communities" />
    );
  } else if (yours.length + others.length === 0) {
    body = (
      <StateBlock
        art="first"
        title={invitations.length > 0 ? "No others yet" : "No communities yet"}
        line="Start one for the cubers around you."
        action={{ label: "New community", onPress: startOne }}
      />
    );
  } else {
    body = (
      <Arrive>
        {yours.length > 0 ? (
          <View className={others.length > 0 ? "mb-[26px]" : ""}>
            <SectionHeading title="Yours" />
            <View className="-mx-5">
              {yours.map((item, index) => (
                <CommunityRow
                  key={item.id}
                  item={item}
                  standing={data.ownedIds.has(item.id) ? "owner" : "member"}
                  joining={false}
                  last={index === yours.length - 1}
                  onOpen={() => openCommunity(item.id)}
                  onJoin={() => {}}
                />
              ))}
            </View>
          </View>
        ) : null}
        {others.length > 0 ? <SectionHeading title="Discover" /> : null}
      </Arrive>
    );
  }

  return (
    <Page
      tab
      stage={
        <CommunitiesStage
          right={
            <GlassPill>
              <PillButton
                icon="search"
                size={22}
                label="Search communities"
                onPress={() => router.push("/community-search")}
              />
              <PillButton icon="plus" size={22} label="New community" onPress={startOne} />
            </GlassPill>
          }
        >
          {invitations.length > 0 ? (
            <InvitationCards
              invitations={invitations}
              busy={busy}
              onOpen={openCommunity}
              onAnswer={(community, accept) => void answer(community, accept)}
            />
          ) : null}
        </CommunitiesStage>
      }
      outOfDate={outOfDate}
      {...pull}
      list={{
        items: others,
        keyOf: (item) => item.id,
        row: (item, index) => (
          <CommunityRow
            item={item}
            standing={data?.askedIds.has(item.id) ? "asked" : "none"}
            joining={joiningId === item.id}
            last={index === others.length - 1}
            onOpen={() => openCommunity(item.id)}
            onJoin={() => void join(item)}
          />
        ),
      }}
    >
      {body}
      {overlays}
    </Page>
  );
}
