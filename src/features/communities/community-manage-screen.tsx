import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { Icon, type IconName } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Tile, TileRow } from "@/components/ui/tile";
import { Title } from "@/components/ui/title";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { Faces } from "@/features/cubemeets/faces";
import { StageCube } from "@/features/cubemeets/live/live-header";
import { whoAsks } from "@/features/cubemeets/live/names";
import { shareOfCommunity } from "@/features/sharing/links";
import { ShareSheet } from "@/features/sharing/share-sheet";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import type { MembershipType } from "./communities-api";
import { deleteCommunity } from "./community-delete-api";
import type { CommunityDetail } from "./community-detail-api";
import { useCommunityPage } from "./use-community-page";
import { WhoCanJoinSheet } from "./who-can-join-sheet";

function MembersTile({
  detail,
  onPress,
  onInvite,
}: {
  detail: CommunityDetail;
  onPress: () => void;
  onInvite: () => void;
}) {
  const count = detail.memberCount.toLocaleString("en-US");
  return (
    <Tile label={"Members, " + count} className="gap-4 p-[18px]" onPress={onPress}>
      <View style={{ pointerEvents: "box-none" }} className="flex-row items-center justify-between">
        <Text style={{ pointerEvents: "none" }} className="type-heading-group text-ink">
          Members
        </Text>
        <RoundButton
          icon="addperson"
          kind="main"
          size={44}
          label="Invite people"
          onPress={onInvite}
        />
      </View>
      <View pointerEvents="none" className="flex-row items-center justify-between gap-3">
        <Text style={TABULAR} maxFontSizeMultiplier={1.3} className="type-time-entry text-ink">
          {count}
        </Text>
        <Faces people={detail.faces} on="tile" />
      </View>
    </Tile>
  );
}

const JOINING: Record<MembershipType, { icon: IconName; line: string }> = {
  open: { icon: "people", line: "Anyone" },
  approval: { icon: "hand", line: "Ask first" },
  private: { icon: "lock", line: "Private" },
};

function JoiningTile({ type, onPress }: { type: MembershipType; onPress: () => void }) {
  const { icon, line } = JOINING[type];
  return (
    <Tile
      label={"Who can join, " + line}
      className="flex-1 gap-3.5 px-4 pb-4 pt-3.5"
      onPress={onPress}
    >
      <View pointerEvents="none" className="h-11 flex-row items-center justify-between">
        <Icon name={icon} size={26} color={colors.primary} />
        <Icon name="next" size={18} color={colors.primary} />
      </View>
      <View pointerEvents="none" className="gap-0.5">
        <Text className="type-heading-group text-ink">Who can join</Text>
        <Text className="type-body-small text-muted">{line}</Text>
      </View>
    </Tile>
  );
}

function RequestsTile({ names, onPress }: { names: string[]; onPress: () => void }) {
  const waiting = names.length > 0;
  const line = waiting ? whoAsks(names) : "Nobody right now";
  return (
    <Tile
      label={"Want to join, " + names.length + ", " + line}
      className="flex-1 gap-3.5 px-4 pb-4 pt-3.5"
      onPress={onPress}
    >
      <View pointerEvents="none" className="h-11 flex-row items-center justify-between">
        <Icon name="people" size={26} color={colors.primary} />
        <Text style={TABULAR} maxFontSizeMultiplier={1.3} className="type-time-mine text-ink">
          {names.length}
        </Text>
      </View>
      <View pointerEvents="none" className="gap-0.5">
        <Text className="type-heading-group text-ink">Want to join</Text>
        <View className="flex-row items-center gap-[7px]">
          {waiting ? <View className="h-2.5 w-2.5 rounded-[3px] bg-live" /> : null}
          <Text className="type-body-small shrink text-muted">{line}</Text>
        </View>
      </View>
    </Tile>
  );
}

// Everything the owner can change, behind the gear of the community.
export function CommunityManageScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const insets = useSafeAreaInsets();
  const { state, outOfDate, refresh, retry } = useCommunityPage(communityId, userId);
  const pull = usePullRefresh(refresh);
  const [choosing, setChoosing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const params = { id: communityId };
  const back = () => goBackOr({ pathname: "/communities/[id]", params });
  const remove = useConfirmAction<true>(
    () => deleteCommunity(communityId),
    // Its page is gone too.
    () => router.dismissTo("/communities"),
  );

  if (state.kind !== "ready" || state.detail.relation !== "owner") {
    return (
      <Page toolbar={<Toolbar title="Manage" onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading this community" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load this community"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" || state.kind === "ready" ? (
          <NotAvailable
            onBack={() => router.dismissTo("/communities")}
            backLabel="Back to Communities"
          />
        ) : null}
      </Page>
    );
  }

  const { detail } = state;
  // Nobody has to ask in an open community. In a private one only those who asked before are left.
  const asks =
    detail.membershipType === "approval" ||
    (detail.membershipType === "private" && detail.requests.length > 0);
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
                <RoundButton
                  icon="pencil"
                  kind="glass"
                  label="Edit details"
                  onPress={() => router.push({ pathname: "/communities/edit/[id]", params })}
                />
              }
            />
          }
          art={<StageCube top={insets.top} small />}
        >
          <View className="gap-2 px-5 pb-[26px] pt-[22px]">
            <Title kind="stage" maxFontSizeMultiplier={1.15} className="text-on-primary">
              Manage
            </Title>
            <Text numberOfLines={2} className="type-label-control max-w-[230px] text-on-primary">
              {detail.name}
            </Text>
          </View>
        </Stage>
      }
      outOfDate={outOfDate}
      {...pull}
    >
      <View className="gap-3">
        <MembersTile
          detail={detail}
          onPress={openMembers}
          onInvite={() =>
            router.push({ pathname: "/community-members", params: { ...params, invite: "1" } })
          }
        />
        <View className="flex-row gap-3">
          <JoiningTile type={detail.membershipType} onPress={() => setChoosing(true)} />
          {asks ? <RequestsTile names={detail.requests} onPress={openMembers} /> : null}
        </View>
        <View className="overflow-hidden rounded-card bg-tint">
          <TileRow icon="share" label="Share" onPress={() => setSharing(true)} last={false} />
          <TileRow
            icon="swap"
            label="Hand over"
            onPress={() => router.push({ pathname: "/transfer-ownership", params })}
            last={false}
          />
          <TileRow
            icon="trash"
            label="Delete community"
            onPress={() => remove.ask(true)}
            danger
            last
          />
        </View>
      </View>
      <Presence>
        {sharing ? (
          <ShareSheet target={shareOfCommunity(detail)} onClose={() => setSharing(false)} />
        ) : null}
      </Presence>
      <Presence>
        {choosing ? (
          <WhoCanJoinSheet detail={detail} onClose={() => setChoosing(false)} onChanged={refresh} />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...remove.dialog}
        title={"Delete " + detail.name + "?"}
        message={
          "Its finished Cubemeets stay, without a community. The others are deleted. It can\u2019t be undone."
        }
        confirmLabel="Delete"
      />
    </Page>
  );
}
