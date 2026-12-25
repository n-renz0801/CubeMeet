import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { ActionMenu, MenuButton, type MenuItem } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { useCubemeetsList } from "@/features/cubemeets/use-cubemeets-list";
import { CommunityRecords } from "@/features/records/community-records";

import { memberCountLabel } from "./community-card";
import { CommunityCubemeets } from "./community-cubemeets";
import { deleteCommunity } from "./community-delete-api";
import { loadCommunityDetail, type CommunityDetail } from "./community-detail-api";
import { CommunityEmblem } from "./community-emblem";
import { InvitationCard } from "./community-invitation-card";
import {
  cancelJoinRequest,
  joinCommunity,
  leaveCommunity,
  type MembershipResult,
} from "./community-membership-api";
import { useCommunityPeople } from "./community-people";
import { TransferCard } from "./community-transfer-card";

const EMBLEM_SIZE = 64;

// `version` goes up every time a reload finishes. The cards are keyed by it, so their own state (a
// running action, an open dialog, an error) starts fresh with the new data.
type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; detail: CommunityDetail; version: number };

// The community page: who they are, the one thing to do (join, or answer an invitation), then its
// Cubemeets, records and people. What the owner can do is in Manage; a member leaves from More.
export function CommunityDetailView({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  // The last read failed. What is on screen stays, marked as out of date.
  const [failed, setFailed] = useState(false);
  // Goes up with every reload: the records and the people read again too.
  const [reloadKey, setReloadKey] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  // Only the newest read may change the screen.
  const latest = useRef(0);
  const cubemeets = useCubemeetsList({ status: null, mine: false, communityId, search: "" });

  const load = useCallback(() => {
    const call = ++latest.current;
    return loadCommunityDetail(communityId, userId).then((result) => {
      if (call !== latest.current) return;
      setFailed(result.status === "error");
      setState((previous) => {
        const version = previous.status === "ready" ? previous.version + 1 : 0;
        if (result.status === "ok") return { status: "ready", detail: result.detail, version };
        // A failed quiet reload keeps what is already on screen (and still counts as a finished
        // reload, so a running action stops waiting).
        if (result.status === "error" && previous.status === "ready") {
          return { ...previous, version };
        }
        return { status: result.status };
      });
    });
  }, [communityId, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    setReloadKey((n) => n + 1);
    return load();
  }, [load]);
  // Coming back to this screen (for example after saving an edit) reloads quietly. The list of
  // Cubemeets does that by itself.
  useRefreshOnReturn(reload);
  const pull = usePullRefresh(() => Promise.all([reload(), cubemeets.refresh()]));

  const remove = useConfirmAction<CommunityDetail>(
    (community) => deleteCommunity(community.id),
    () => router.dismissTo("/communities"),
  );
  const leave = useConfirmAction<CommunityDetail>(
    (community) => leaveCommunity(community.id),
    () => void reload(),
  );

  const people = useCommunityPeople({
    communityId,
    detail: state.status === "ready" ? state.detail : null,
    reloadKey,
    onChanged: reload,
  });

  const back = () => goBackOr("/communities");

  if (state.status !== "ready") {
    return (
      <Screen title="Community" onBack={back}>
        {state.status === "loading" ? (
          <RowSkeleton label="Loading community" />
        ) : state.status === "error" ? (
          <ErrorBlock
            onRetry={() => {
              setState({ status: "loading" });
              void reload();
            }}
          />
        ) : (
          <StateBlock
            icon="alert-circle"
            title="Community not found"
            line="It may have been deleted. Go back to the list to find another one."
          />
        )}
      </Screen>
    );
  }

  const { detail, version } = state;
  const params = { id: detail.id };
  const isOwner = detail.relation === "owner";
  const items: MenuItem[] = isOwner
    ? [
        {
          label: "Edit details",
          icon: "pencil",
          onPress: () => router.push({ pathname: "/communities/edit/[id]", params }),
        },
        {
          label: "Invite people",
          icon: "person-add",
          onPress: () => router.push({ pathname: "/invite-people", params }),
        },
        {
          label: "Transfer ownership",
          icon: "swap-horizontal",
          onPress: () => router.push({ pathname: "/transfer-ownership", params }),
        },
        {
          label: "Delete community",
          icon: "trash",
          danger: true,
          onPress: () => remove.ask(detail),
        },
      ]
    : detail.relation === "member"
      ? [
          {
            label: "Leave community",
            icon: "log-out",
            danger: true,
            onPress: () => leave.ask(detail),
          },
        ]
      : [];
  const menuTitle = isOwner ? "Manage" : "More";
  // Owners and members have nothing to do here. Accept and Decline of an invitation take the place
  // of the button.
  const canJoin =
    (detail.relation === "none" || detail.relation === "pending") &&
    (detail.invitation === null || detail.transfer !== null);

  return (
    <Screen
      onBack={back}
      headerRight={
        items.length > 0 ? (
          <MenuButton label={menuTitle} onHeader onPress={() => setMenuOpen(true)} />
        ) : null
      }
      headerContent={<Identity detail={detail} />}
      outOfDate={failed || cubemeets.outOfDate}
      {...pull}
      list={people.list}
      footer={
        canJoin ? <JoinArea key={"join" + version} detail={detail} onChanged={reload} /> : null
      }
    >
      <View className="gap-6">
        {detail.transfer ? (
          <TransferCard
            key={"transfer" + version}
            communityId={detail.id}
            transfer={detail.transfer}
            onChanged={reload}
          />
        ) : detail.invitation ? (
          <InvitationCard
            key={"invitation" + version}
            communityId={detail.id}
            invitation={detail.invitation}
            onChanged={reload}
          />
        ) : null}
        {detail.description ? (
          <Text className="px-1 font-body text-base text-ink">{detail.description}</Text>
        ) : null}
        <CommunityCubemeets list={cubemeets} />
        <CommunityRecords communityId={detail.id} reloadKey={reloadKey} />
        {people.above}
      </View>
      {people.dialogs}

      <ActionMenu
        visible={menuOpen}
        title={menuTitle}
        items={items}
        onClose={() => setMenuOpen(false)}
      />
      <ConfirmDialog
        {...remove.dialog}
        title="Delete this community?"
        message={
          "This removes the community, all its members and all its Cubemeets with their results. This can\u2019t be undone."
        }
        confirmLabel="Delete"
      />
      <ConfirmDialog
        {...leave.dialog}
        title="Leave this community?"
        message={
          detail.membershipType === "open"
            ? "You can join again any time."
            : "You\u2019ll need to send a request to join again."
        }
        confirmLabel="Leave"
      />
    </Screen>
  );
}

// The emblem, the full name and two chips (member count, Open or Approval).
function Identity({ detail }: { detail: CommunityDetail }) {
  const countLabel = memberCountLabel(detail.memberCount);
  const open = detail.membershipType === "open";
  return (
    <View className="mt-2 flex-row items-center">
      <CommunityEmblem name={detail.name} size={EMBLEM_SIZE} />
      <View className="ml-4 flex-1">
        <Text accessibilityRole="header" className="font-heading-extrabold text-xl text-ink">
          {detail.name}
        </Text>
        <View
          accessible
          accessibilityLabel={
            countLabel + ", " + (open ? "open to join" : "approval needed to join")
          }
          className="mt-2 flex-row flex-wrap gap-2"
        >
          <Chip label={countLabel} />
          <Chip label={open ? "Open" : "Approval"} />
        </View>
      </View>
    </View>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-ink/[0.06] px-3 py-1">
      <Text className="font-body-medium text-sm text-ink" style={{ fontVariant: ["tabular-nums"] }}>
        {label}
      </Text>
    </View>
  );
}

// The footer: join, ask to join, or take the request back.
function JoinArea({ detail, onChanged }: { detail: CommunityDetail; onChanged: () => void }) {
  // `busy` stays on after a success until the reload replaces this part.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function perform(action: (id: string) => Promise<MembershipResult>) {
    if (busy) return;
    setError(null);
    setBusy(true);
    const result = await action(detail.id);
    if (result.ok) {
      onChanged();
      return;
    }
    setBusy(false);
    setError(result.message);
  }

  const pending = detail.relation === "pending";
  return (
    <View className="gap-2">
      {error ? <FormError message={error} /> : null}
      {pending ? (
        <Text className="text-center font-body text-base text-muted">
          Your request is waiting for the owner.
        </Text>
      ) : null}
      <Button
        label={
          pending
            ? "Cancel request"
            : detail.membershipType === "open"
              ? "Join community"
              : "Request to join"
        }
        variant={pending ? "tonal" : "primary"}
        large
        loading={busy}
        onPress={() => void perform(pending ? cancelJoinRequest : joinCommunity)}
      />
    </View>
  );
}
