import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { Faces } from "@/features/cubemeets/faces";
import { PrivateLabel } from "@/features/cubemeets/kind";
import { GlassPill, MeetName, PillButton, StageCube } from "@/features/cubemeets/live/live-header";
import { whoAsks } from "@/features/cubemeets/live/names";
import { useCubemeetsList } from "@/features/cubemeets/use-cubemeets-list";
import { useJoin } from "@/features/cubemeets/use-join";
import { canShareCommunity, shareOfCommunity } from "@/features/sharing/links";
import { PrivatePage } from "@/features/sharing/private-page";
import { ShareSheet } from "@/features/sharing/share-sheet";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { membersText } from "./communities-api";
import { CommunityActions, hasActions } from "./community-actions";
import { CommunityCubemeets } from "./community-cubemeets";
import type { CommunityDetail } from "./community-detail-api";
import { leaveCommunity } from "./community-membership-api";
import { TopRecords } from "./top-records";
import { useCommunityPage } from "./use-community-page";

// A longer text has no place beside the cube: it becomes a part of the page.
const STAGE_TEXT = 90;

// The line under the name: who asks something of this person, else what the community is about.
function stageLine({ transfer, invitation, description }: CommunityDetail): string | null {
  if (transfer) return transfer.fromName + " wants to hand it over to you.";
  if (invitation) return invitation.inviterName + " invited you.";
  return description !== null && description.length <= STAGE_TEXT ? description : null;
}

// For the owner: people wait for an answer.
function RequestsCard({ names, onPress }: { names: string[]; onPress: () => void }) {
  const title =
    names.length === 1 ? "1 person wants to join" : names.length + " people want to join";
  return (
    <View className="min-h-[82px] flex-row items-center gap-4 rounded-card bg-tint py-3 pl-[18px] pr-3.5">
      <View>
        <Icon name="people" size={34} color={colors.primary} />
        <View className="absolute -right-2 -top-1 h-[15px] w-[15px] rounded-[5px] border-2 border-tint bg-live" />
      </View>
      <View className="flex-1">
        <Text numberOfLines={2} className="type-body-name text-ink">
          {title}
        </Text>
        <Text numberOfLines={2} className="type-body-small text-muted">
          {whoAsks(names)}
        </Text>
      </View>
      <Button
        small
        label="Review"
        accessibilityLabel={"Review, " + title.toLowerCase()}
        onPress={onPress}
      />
    </View>
  );
}

// The page of one community: its Cubemeets, records and members. At the bottom the one thing someone who
// is not in it can do; its owner invites and manages from the stage.
export function CommunityPage({
  communityId,
  userId,
  justCreated = false,
}: {
  communityId: string;
  userId: string;
  // A new private one opens its link: without it nobody finds it.
  justCreated?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { state, outOfDate, reloads, refresh, retry } = useCommunityPage(communityId, userId);
  const found = state.kind === "ready";
  const cubemeets = useCubemeetsList({ status: null, mine: false, communityId, search: "" }, found);
  const join = useJoin({ visitor: false, onChanged: cubemeets.refresh });
  const pull = usePullRefresh(() => Promise.all([refresh(), cubemeets.refresh()]));
  const leave = useConfirmAction<true>(
    () => leaveCommunity(communityId),
    () => void refresh(),
  );
  const [sharing, setSharing] = useState(justCreated);
  const back = () => goBackOr("/communities");
  function closeShare() {
    setSharing(false);
    // A reload of the page doesn't open it again.
    if (justCreated) router.setParams({ created: undefined });
  }

  if (state.kind === "notFound" && state.closed) {
    return <PrivatePage {...state.closed} onBack={back} onRefresh={refresh} />;
  }
  if (!found) {
    return (
      <Page toolbar={<Toolbar onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading this community" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load this community"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" ? (
          <NotAvailable onBack={back} backLabel="Back to Communities" />
        ) : null}
      </Page>
    );
  }

  const { detail } = state;
  const { name, description, relation, memberCount } = detail;
  const params = { id: detail.id };
  const line = stageLine(detail);
  const openMembers = () => router.push({ pathname: "/community-members", params });

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage
          toolbar={
            <Toolbar
              on="stage"
              onBack={back}
              right={
                relation === "owner" ? (
                  <GlassPill>
                    <PillButton
                      icon="share"
                      size={24}
                      label="Share"
                      onPress={() => setSharing(true)}
                    />
                    <PillButton
                      icon="addperson"
                      size={24}
                      label="Invite people"
                      onPress={() =>
                        router.push({
                          pathname: "/community-members",
                          params: { ...params, invite: "1" },
                        })
                      }
                    />
                    <PillButton
                      icon="gear"
                      size={25}
                      label="Manage"
                      onPress={() => router.push({ pathname: "/community-manage", params })}
                    />
                  </GlassPill>
                ) : canShareCommunity(detail) ? (
                  <RoundButton
                    icon="share"
                    kind="glass"
                    label="Share"
                    onPress={() => setSharing(true)}
                  />
                ) : undefined
              }
            />
          }
          art={<StageCube top={insets.top} />}
        >
          <View className="gap-3 px-5 pb-7 pt-[26px]">
            <MeetName name={name} />
            {detail.membershipType === "private" ? <PrivateLabel /> : null}
            {line !== null ? (
              <Text className="type-body-small max-w-[200px] text-on-stage">{line}</Text>
            ) : null}
          </View>
        </Stage>
      }
      footer={
        hasActions(detail) ? <CommunityActions detail={detail} onChanged={refresh} /> : undefined
      }
      outOfDate={outOfDate || cubemeets.outOfDate}
      {...pull}
    >
      <View className="gap-7">
        {detail.requests.length > 0 ? (
          <RequestsCard names={detail.requests} onPress={openMembers} />
        ) : null}
        <CommunityCubemeets list={cubemeets} join={join} />
        {relation === "owner" || relation === "member" ? (
          <TopRecords communityId={detail.id} reloads={reloads} />
        ) : null}
        <View>
          <SectionHeading title="Members" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={membersText(memberCount)}
            onPress={openMembers}
            className="min-h-[44px] flex-row items-center gap-2.5 active:opacity-70"
          >
            <Faces people={detail.faces} />
            <View className="flex-1" />
            <Text style={TABULAR} className="type-label-control text-muted">
              {memberCount.toLocaleString("en-US")}
            </Text>
            <Icon name="next" size={17} color={colors.primary} />
          </Pressable>
        </View>
        {description !== null && description !== line ? (
          <View>
            <SectionHeading title="About" />
            <Text className="type-body-regular text-neutral">{description}</Text>
          </View>
        ) : null}
        {relation === "member" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => leave.ask(true)}
            className="min-h-[60px] flex-row items-center gap-3 rounded-card bg-tint px-4 py-3 active:bg-line"
          >
            <Icon name="logout" size={26} color={colors.error} />
            <Text className="type-body-name flex-1 text-error">Leave community</Text>
          </Pressable>
        ) : null}
      </View>
      {join.overlays}
      <Presence>
        {sharing && canShareCommunity(detail) ? (
          <ShareSheet target={shareOfCommunity(detail)} onClose={closeShare} />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...leave.dialog}
        title={"Leave " + name + "?"}
        message={
          detail.membershipType === "open"
            ? "You can join again any time."
            : detail.membershipType === "private"
              ? "To come back, you need the link."
              : "To come back, you ask to join again."
        }
        confirmLabel="Leave"
        cancelLabel="Stay"
      />
    </Page>
  );
}
