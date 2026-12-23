import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useNavigation } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { CommunityRecords } from "@/features/records/community-records";

import {
  DETAIL_FAILED_MESSAGE,
  loadCommunityDetail,
  type CommunityDetail,
  type CommunityRelation,
} from "./community-detail-api";
import {
  cancelJoinRequest,
  joinCommunity,
  leaveCommunity,
  type MembershipResult,
} from "./community-membership-api";
import { memberCountLabel } from "./community-card";
import { CommunityEmblem } from "./community-emblem";
import { InvitationCard } from "./community-invitation-card";
import { CommunityPeople } from "./community-people";
import { TransferCard } from "./community-transfer-card";
import { StickerDecoration } from "./sticker-decoration";

// Tailwind gray-200, for the loading skeleton (same value as the list screen).
const GRAY_200 = "#E5E7EB";
// The chips on the gradient: navy at 30 percent with white text (same fill as the Friends count
// pill and the Friends chip on another person's profile).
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

// The invitation card is shown only when the person has an invitation and no ownership offer
// (when both exist, only the ownership card is shown).
function invitationShown(detail: CommunityDetail): boolean {
  return detail.invitation !== null && detail.transfer === null;
}

// One full-width button in the first card. The label follows the person's state. The owner gets
// "Invite people" (Edit is the pencil in the header).
function buttonFor(
  relation: CommunityRelation,
  type: CommunityDetail["membershipType"],
): { label: string; variant: "primary" | "tonal"; icon?: "person-add-outline" } {
  switch (relation) {
    case "owner":
      return { label: "Invite people", variant: "primary", icon: "person-add-outline" };
    case "member":
      return { label: "Leave community", variant: "tonal" };
    case "pending":
      return { label: "Cancel request", variant: "tonal" };
    default:
      return type === "open"
        ? { label: "Join community", variant: "primary" }
        : { label: "Request to join", variant: "primary" };
  }
}

type CommunityDetailViewProps = {
  communityId: string;
  userId: string;
};

// The whole community page: gradient header, then the sheet with the cards and the people groups.
export function CommunityDetailView({ communityId, userId }: CommunityDetailViewProps) {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadCommunityDetail(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status === "ok") {
        setState((previous) => ({
          status: "ready",
          detail: result.detail,
          version: previous.status === "ready" ? previous.version + 1 : 0,
        }));
      } else {
        setState((previous) => {
          // A failed quiet reload keeps the card that is already on screen (and still counts
          // as a finished reload, so a running action stops waiting).
          if (result.status === "error" && previous.status === "ready") {
            return { ...previous, version: previous.version + 1 };
          }
          return { status: result.status };
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  // Coming back to this screen (for example after saving an edit) reloads quietly.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener("focus", () => setAttempt((n) => n + 1)), [navigation]);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function reload() {
    setAttempt((n) => n + 1);
  }

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/communities");
  }

  let body;
  if (state.status === "loading") {
    body = <DetailSkeleton />;
  } else if (state.status === "error") {
    body = (
      <View>
        <FormError message={DETAIL_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  } else if (state.status === "not_found") {
    body = (
      <View className="items-center px-4 pt-10">
        <Text
          accessibilityRole="header"
          className="text-center font-heading-extrabold text-[22px] leading-7 text-ink"
        >
          Community not found
        </Text>
        <Text className="mt-2 max-w-[300px] text-center font-body text-base text-gray-600">
          It may have been deleted. Go back to the list to find another one.
        </Text>
      </View>
    );
  } else {
    const detail = state.detail;
    body = (
      <View>
        {detail.transfer ? (
          <View className="mb-4">
            <TransferCard
              key={state.version}
              communityId={detail.id}
              transfer={detail.transfer}
              onChanged={reload}
            />
          </View>
        ) : null}
        {detail.invitation && invitationShown(detail) ? (
          <View className="mb-4">
            <InvitationCard
              key={state.version}
              communityId={detail.id}
              invitation={detail.invitation}
              onChanged={reload}
            />
          </View>
        ) : null}
        <DetailCard key={state.version} detail={detail} onChanged={reload} />
        <CommunityRecords communityId={detail.id} reloadKey={attempt} />
        <CommunityPeople
          communityId={detail.id}
          ownerId={detail.ownerId}
          isOwner={detail.relation === "owner"}
          memberCount={detail.memberCount}
          reloadKey={attempt}
          onChanged={reload}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <DetailHeader detail={state.status === "ready" ? state.detail : null} onBack={goBack} />
      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>
    </View>
  );
}

type DetailHeaderProps = {
  // null while loading or after an error: the header then shows only the back circle.
  detail: CommunityDetail | null;
  onBack: () => void;
};

// Back circle, a pencil circle for the owner, the emblem in a white ring, the full name and two
// chips (member count, Open or Approval). The sticker grid is decoration behind them.
function DetailHeader({ detail, onBack }: DetailHeaderProps) {
  const editButton =
    detail && detail.relation === "owner" ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Edit community"
        onPress={() =>
          router.push({ pathname: "/communities/edit/[id]", params: { id: detail.id } })
        }
        hitSlop={2}
        className="h-11 w-11 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
      >
        <Ionicons name="pencil" size={22} color="#FFFFFF" />
      </Pressable>
    ) : null;

  const countLabel = detail ? memberCountLabel(detail.memberCount) : "";
  const open = detail?.membershipType === "open";

  return (
    <GradientHeader
      onBack={onBack}
      showBell={false}
      right={editButton}
      decoration={<StickerDecoration />}
    >
      {detail ? (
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
              accessibilityLabel={`${countLabel}, ${open ? "open to join" : "approval needed to join"}`}
              className="mt-2 flex-row flex-wrap gap-2"
            >
              <Chip label={countLabel} tabular />
              <Chip label={open ? "Open" : "Approval"} />
            </View>
          </View>
        </View>
      ) : null}
    </GradientHeader>
  );
}

function Chip({ label, tabular = false }: { label: string; tabular?: boolean }) {
  return (
    <View className="rounded-full px-3 py-1" style={{ backgroundColor: CHIP_FILL }}>
      <Text
        className="font-body-medium text-sm text-on-primary"
        style={tabular ? { fontVariant: ["tabular-nums"] } : undefined}
      >
        {label}
      </Text>
    </View>
  );
}

type DetailCardProps = {
  detail: CommunityDetail;
  // Called after a membership action worked: the screen reloads, and the card (which is keyed by
  // the reload) starts fresh with the new state.
  onChanged: () => void;
};

// The first card on the sheet: the description (if any), then one full-width button by state.
// While the invitation card is shown there is no button here: Accept and Decline in that card
// take its place. With no description, no button and no error, nothing is drawn.
function DetailCard({ detail, onChanged }: DetailCardProps) {
  const button = invitationShown(detail) ? null : buttonFor(detail.relation, detail.membershipType);

  // `busy` stays on after a success until the reload replaces this card.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  async function perform(action: () => Promise<MembershipResult>) {
    setError(null);
    setBusy(true);
    const result = await action();
    if (result.ok) {
      onChanged();
      return;
    }
    setBusy(false);
    setLeaveOpen(false);
    setError(result.message);
  }

  function onPress() {
    switch (detail.relation) {
      case "owner":
        router.push({ pathname: "/invite-people", params: { id: detail.id } });
        break;
      case "member":
        setError(null);
        setLeaveOpen(true);
        break;
      case "pending":
        void perform(() => cancelJoinRequest(detail.id));
        break;
      case "none":
        void perform(() => joinCommunity(detail.id));
        break;
      default:
        break;
    }
  }

  const leaveMessage =
    detail.membershipType === "open"
      ? "You can join again any time."
      : "You\u2019ll need to send a request to join again.";

  if (!detail.description && !button && !error) {
    return null;
  }

  return (
    <View className="rounded-2xl bg-card p-4">
      {detail.description ? (
        <Text className="font-body text-[15px] leading-[22px] text-ink">{detail.description}</Text>
      ) : null}
      {error ? (
        <View className={detail.description ? "mt-4" : undefined}>
          <FormError message={error} />
        </View>
      ) : null}
      {button ? (
        <View className={detail.description || error ? "mt-4" : undefined}>
          <Button
            label={button.label}
            variant={button.variant}
            icon={button.icon}
            loading={busy && !leaveOpen}
            onPress={onPress}
            large
          />
        </View>
      ) : null}
      <ConfirmDialog
        visible={leaveOpen}
        title="Leave this community?"
        message={leaveMessage}
        confirmLabel="Leave"
        loading={busy}
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => void perform(() => leaveCommunity(detail.id))}
      />
    </View>
  );
}

// A gray card in the shape of the real one. It does not pulse; a static shape is enough.
function DetailSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading community" className="rounded-2xl bg-card p-4">
      <View className="h-4 w-full rounded-md" style={{ backgroundColor: GRAY_200 }} />
      <View className="mt-2 h-4 w-2/3 rounded-md" style={{ backgroundColor: GRAY_200 }} />
      <View className="mt-4 h-12 w-full rounded-lg" style={{ backgroundColor: GRAY_200 }} />
    </View>
  );
}
