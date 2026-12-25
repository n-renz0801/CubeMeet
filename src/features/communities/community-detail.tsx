import { router, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { ActionMenu, MenuButton, type MenuItem } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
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
import { CommunityPeople } from "./community-people";
import { TransferCard } from "./community-transfer-card";
import { StickerDecoration } from "./sticker-decoration";

// The chips on the gradient: navy at 30 percent with white text.
const CHIP_FILL = "rgba(11,31,102,0.30)";
const EMBLEM_SIZE = 68;
const EMBLEM_RING = 4;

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
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [menuOpen, setMenuOpen] = useState(false);
  const reload = () => setAttempt((n) => n + 1);
  const remove = useConfirmAction<CommunityDetail>(
    (community) => deleteCommunity(community.id),
    () => router.dismissTo("/communities"),
  );
  const leave = useConfirmAction<CommunityDetail>(
    (community) => leaveCommunity(community.id),
    reload,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCommunityDetail(communityId, userId).then((result) => {
      if (cancelled) return;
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
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  // Coming back to this screen (for example after saving an edit) reloads quietly.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener("focus", () => setAttempt((n) => n + 1)), [navigation]);

  const back = () => goBackOr("/communities");

  if (state.status !== "ready") {
    return (
      <Screen title="Community" onBack={back}>
        {state.status === "loading" ? (
          <LoadingBlock label="Loading community" />
        ) : state.status === "error" ? (
          <ErrorBlock
            onRetry={() => {
              setState({ status: "loading" });
              reload();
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

  return (
    <Screen
      onBack={back}
      headerDecoration={<StickerDecoration />}
      headerRight={
        items.length > 0 ? (
          <MenuButton label={menuTitle} onHeader onPress={() => setMenuOpen(true)} />
        ) : null
      }
      headerContent={<Identity detail={detail} />}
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
          <Text className="px-1 font-body text-base leading-6 text-ink">{detail.description}</Text>
        ) : null}
        {/* Accept and Decline take the place of the join button. */}
        {detail.invitation && !detail.transfer ? null : (
          <JoinArea key={"join" + version} detail={detail} onChanged={reload} />
        )}
        <CommunityCubemeets communityId={detail.id} />
        <CommunityRecords communityId={detail.id} reloadKey={attempt} />
        <CommunityPeople
          communityId={detail.id}
          ownerId={detail.ownerId}
          isOwner={isOwner}
          memberCount={detail.memberCount}
          reloadKey={attempt}
          onChanged={reload}
        />
      </View>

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

// The emblem in a white ring, the full name and two chips (member count, Open or Approval).
function Identity({ detail }: { detail: CommunityDetail }) {
  const countLabel = memberCountLabel(detail.memberCount);
  const open = detail.membershipType === "open";
  return (
    <View className="mt-4 flex-row items-center">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="rounded-[20px] bg-card"
        style={{ width: EMBLEM_SIZE, height: EMBLEM_SIZE, padding: EMBLEM_RING }}
      >
        <CommunityEmblem name={detail.name} size={EMBLEM_SIZE - EMBLEM_RING * 2} />
      </View>
      <View className="ml-4 flex-1">
        <Text
          accessibilityRole="header"
          className="font-heading-extrabold text-[22px] leading-7 text-on-primary"
        >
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
    <View className="rounded-full px-3 py-1" style={{ backgroundColor: CHIP_FILL }}>
      <Text
        className="font-body-medium text-sm text-on-primary"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {label}
      </Text>
    </View>
  );
}

// Join, ask to join, or take the request back. Owners and members have nothing to do here.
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

  if (detail.relation !== "none" && detail.relation !== "pending") return null;
  const pending = detail.relation === "pending";
  return (
    <View className="gap-3">
      {error ? <FormError message={error} /> : null}
      {pending ? (
        <Text className="px-1 font-body text-base text-gray-600">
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
