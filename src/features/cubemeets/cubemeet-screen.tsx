import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  type DimensionValue,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { CommunityEmblem } from "@/features/communities/community-emblem";
import { supabase } from "@/lib/supabase";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { CubeArt, FrostedSquares } from "./cubemeet-cube-art";
import { ConcludedCubeArt } from "./cubemeet-wreath";
import {
  concludeCubemeet,
  deleteCubemeet,
  fetchCubemeet,
  startCubemeet,
  type CubemeetRecord,
  type CubemeetStatus,
} from "./cubemeets-api";
import { formatDatesRow, type DatesValue } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";
import { Hairline, InfoRow, PillButton, dateTileOf } from "./cubemeet-parts";
import {
  DestructivePill,
  ManageCubemeetDialog,
  type ManageKind,
  type ManagePhase,
} from "./manage-cubemeet-dialog";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";
import { EventsCard } from "./events-card";
import { RegistrationCard } from "./registration-card";
import { UpcomingSignup } from "./upcoming-signup";
import { offsetLabel, offsetMinutes, wallToInstant } from "./time-zones";

// Plain color strings (icons and styles need them). Same family as Review and Created.
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
// Pale red behind the error text: the error color on it is about 4.9 to 1.
const ERROR_FILL = "#FDECEC";

const QUIET_TEXT = "#475066";
const BONE = "#DDE5F7";
const BONE_ON_BLUE = "rgba(255, 255, 255, 0.25)";
const COPIED_MS = 2000;
const MAX_DESCRIPTION_LINES = 5;
const NOTE_TEXT = "#2B3566";
const CONCLUDED_NOTE = "This Cubemeet is concluded and can\u2019t be edited.";

type IconName = ComponentProps<typeof Ionicons>["name"];

type PageStatus = "upcoming" | "ongoing" | "concluded";

// What the page loader is doing.
type PageState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "notFound" }
  | {
      kind: "ready";
      cubemeet: CubemeetRecord;
      viewerId: string | null;
      // Every organizer (the creator included), or null when they could not be read.
      organizers: OrganizerPerson[] | null;
    };

// The values the page shows, worked out from the saved Cubemeet.
type CubemeetPageData = {
  name: string;
  description: string;
  status: PageStatus;
  dates: DatesValue;
  locationText: string;
  locationDetail: string | null;
  locationKind: "physical" | "online" | "none";
  // The meeting link that a tap copies (online with a link only), otherwise null.
  copyValue: string | null;
  communityId: string | null;
  communityName: string | null;
  creatorId: string | null;
  creatorName: string;
  creatorAvatarPath: string | null;
};

// A draft has no page (it opens in the create flow), so it has no page status.
function toPageStatus(status: CubemeetStatus): PageStatus | null {
  return status === "draft" ? null : status;
}

function pageDataOf(cubemeet: CubemeetRecord, status: PageStatus): CubemeetPageData {
  const link = cubemeet.location.link.trim();
  return {
    name: cubemeet.name.trim(),
    description: cubemeet.description.trim(),
    status,
    dates: cubemeet.dates,
    locationText: formatLocation(cubemeet.location),
    locationDetail: locationDetail(cubemeet.location),
    locationKind: cubemeet.location.type,
    copyValue: cubemeet.location.type === "online" && link !== "" ? link : null,
    communityId: cubemeet.community?.id ?? null,
    communityName: cubemeet.community?.name ?? null,
    creatorId: cubemeet.creator?.id ?? null,
    creatorName: cubemeet.creator?.name ?? "Someone",
    creatorAvatarPath: cubemeet.creator?.avatarPath ?? null,
  };
}

// Status chips: dark text on a pale fill (all above 4.5 to 1), and each carries its word.
const STATUS_CHIP: Record<
  PageStatus,
  { label: string; icon: IconName; fill: string; text: string }
> = {
  upcoming: { label: "Upcoming", icon: "time", fill: "#EDE9FE", text: "#6D28D9" },
  ongoing: { label: "Ongoing", icon: "play-circle", fill: "#DCFCE7", text: "#166534" },
  concluded: {
    label: "Concluded",
    icon: "checkmark-circle",
    fill: "#F3F4F6",
    text: "#4B5563",
  },
};

// The original time zone as an offset, for example " (GMT+8)", read at the start moment.
function zoneSuffix(dates: DatesValue): string {
  const date = dates.startDate ?? dates.endDate;
  if (!date) return "";
  const time = dates.startTime ?? { h: 12, min: 0 };
  const moment = wallToInstant({ ...date, ...time }, dates.tzId);
  return " (" + offsetLabel(offsetMinutes(moment, dates.tzId)) + ")";
}

function SectionHead({
  icon,
  title,
  action,
}: {
  icon: IconName;
  title: string;
  // An optional link at the right end of the heading, with its own spoken label.
  action?: { label: string; spoken: string; onPress: () => void };
}) {
  return (
    <View className="mb-2 mt-7 flex-row items-center gap-2 px-1">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.spoken}
          onPress={action.onPress}
          className="min-h-11 justify-center px-1 active:opacity-70"
        >
          <Text className="font-body-medium text-base text-primary">{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Bone({
  width,
  height,
  radius = 8,
  color = BONE,
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
  color?: string;
}) {
  return <View style={{ width, height, borderRadius: radius, backgroundColor: color }} />;
}

// The header and body that every frame shares: the shared gradient header, then a body with
// rounded top corners over it.
function PageShell({
  onBack,
  onShare,
  header,
  children,
}: {
  onBack: () => void;
  onShare?: () => void;
  header?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader
        onBack={onBack}
        showBell={false}
        decoration={<FrostedSquares />}
        right={
          onShare ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share"
              onPress={onShare}
              className="h-11 w-11 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
            >
              <Ionicons name="share-social" size={22} color="#FFFFFF" />
            </Pressable>
          ) : null
        }
      >
        {header ? <View className="mt-4">{header}</View> : null}
      </GradientHeader>
      <ScrollView
        className="flex-1"
        style={{
          marginTop: -HEADER_OVERLAP,
          backgroundColor: CREATE_PAGE_BG,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 12) + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2 pt-5">{children}</View>
      </ScrollView>
    </View>
  );
}

function LoadingFrame({ onBack }: { onBack: () => void }) {
  return (
    <PageShell
      onBack={onBack}
      header={
        <View className="gap-2">
          <Bone width="70%" height={22} color={BONE_ON_BLUE} />
          <Bone width="45%" height={22} color={BONE_ON_BLUE} />
          <Bone width={96} height={28} radius={14} color={BONE_ON_BLUE} />
        </View>
      }
    >
      <View
        accessible
        accessibilityLabel="Loading this Cubemeet"
        accessibilityState={{ busy: true }}
      >
        <View style={CARD_SHADOW} className="flex-row items-center gap-3 rounded-2xl bg-card p-4">
          <Bone width={48} height={48} radius={11} />
          <View className="flex-1 gap-2">
            <Bone width="75%" height={14} />
            <Bone width="55%" height={12} />
          </View>
        </View>
        <View className="mb-2 mt-6 flex-row items-center gap-2">
          <Bone width={18} height={18} radius={5} />
          <Bone width={110} height={16} />
        </View>
        <View style={CARD_SHADOW} className="flex-row items-center gap-3 rounded-2xl bg-card p-4">
          <Bone width={44} height={44} radius={10} />
          <Bone width="50%" height={14} />
        </View>
      </View>
    </PageShell>
  );
}

function ErrorFrame({
  onBack,
  onRetry,
  notFound,
}: {
  onBack: () => void;
  onRetry: () => void;
  // True when the Cubemeet is not there for this person: trying again cannot help.
  notFound: boolean;
}) {
  return (
    <PageShell onBack={onBack}>
      <View
        accessibilityRole="alert"
        className="mt-6 items-center px-4 py-6"
        style={{ backgroundColor: ERROR_FILL, borderRadius: 16, borderCurve: "continuous" }}
      >
        <Ionicons name="alert-circle" size={36} color={ERROR} />
        <Text className="mt-2 text-center font-body-medium text-base" style={{ color: ERROR }}>
          {notFound
            ? "This Cubemeet isn\u2019t available. It may have been deleted."
            : "Couldn\u2019t load this Cubemeet. Try again."}
        </Text>
        {notFound ? null : (
          <View className="mt-4 self-stretch">
            <PillButton label="Try again" onPress={onRetry} variant="primary" icon="refresh" />
          </View>
        )}
      </View>
    </PageShell>
  );
}

// The id of the signed-in person (the profile id equals the Auth id today), or null. The page
// compares it with the creator to decide whether to show the management tools.
async function viewerIdOf(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}

// One line of the Organizers card.
type OrganizerEntry = {
  key: string;
  // The profile a tap opens; null for a deleted account (nothing to open).
  id: string | null;
  name: string;
  avatarPath: string | null;
  creator: boolean;
};

// The creator first (with the Creator tag), then the other organizers in the order they were
// appointed. When the organizers could not be read only the creator is listed.
function organizerEntries(
  data: CubemeetPageData,
  creatorId: string,
  people: OrganizerPerson[] | null,
): OrganizerEntry[] {
  const first: OrganizerEntry = {
    key: "creator",
    id: data.creatorId,
    name: data.creatorName,
    avatarPath: data.creatorAvatarPath,
    creator: true,
  };
  if (!people) return [first];
  const others = people
    .filter((person) => person.id !== creatorId)
    .map((person) => ({
      key: person.id,
      id: person.username === "" ? null : person.id,
      name: person.name,
      avatarPath: person.avatarPath,
      creator: false,
    }));
  return [first, ...others];
}

// One row of the Hosted by group: a 44 px leading element, the name, a quiet second line and a
// chevron when the row opens something.
function HostRow({
  leading,
  title,
  subtitle,
  onPress,
}: {
  leading: ReactNode;
  title: string;
  subtitle: string;
  // Null when there is nothing to open.
  onPress: (() => void) | null;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={subtitle + ", " + title}
      disabled={onPress === null}
      onPress={onPress ?? undefined}
      className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:opacity-80"
    >
      {leading}
      <View className="flex-1">
        <Text numberOfLines={2} className="font-body-medium text-base text-ink">
          {title}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {subtitle}
        </Text>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} /> : null}
    </Pressable>
  );
}

// The Cubemeet page (route `/cubemeet?id=...`). A gradient header with the name, status and
// description, then in order of need: when and where, the organizer buttons, Registration,
// Events, Hosted by (community and organizers) and, for the creator, Delete.
export function CubemeetScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [copied, setCopied] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState<PageState>({ kind: "loading" });
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [manageKind, setManageKind] = useState<ManageKind>("start");
  const [manageOpen, setManageOpen] = useState(false);
  const [managePhase, setManagePhase] = useState<ManagePhase>("ready");

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  // Loads the Cubemeet. State is set inside the promise callback (a lint rule); the retry button
  // sets "loading" first and then changes `reloadKey` to run this again.
  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    void Promise.all([fetchCubemeet(id), viewerIdOf(), fetchOrganizers(id)]).then(
      ([result, viewerId, people]) => {
        if (!active) return;
        if (result.ok) {
          setPage({
            kind: "ready",
            cubemeet: result.cubemeet,
            viewerId,
            organizers: people.ok ? people.items : null,
          });
        } else {
          setPage({ kind: result.notFound ? "notFound" : "error" });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  // Coming back from Edit Cubemeet: load the page again. What is shown stays on screen until the
  // new copy arrives. The first focus is the normal first load, so it is skipped.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      setReloadKey((key) => key + 1);
    }, []),
  );

  function onRetry() {
    setPage({ kind: "loading" });
    setReloadKey((key) => key + 1);
  }

  // Sharing a link and a QR code is slice 4.
  function onShare() {
    Alert.alert("Share", "Sharing a link and a QR code is not built yet.");
  }

  // Edit opens the create flow in edit mode (screen 12).
  function onEdit() {
    if (!id) return;
    router.push({ pathname: "/create-cubemeet", params: { id } });
  }

  // Start, Conclude and Delete are screen 13. The dialog opens from the creator tools; Confirm
  // runs the database function. Start and Conclude reload the page (the status changes), Delete
  // goes back to the Cubemeets tab. A failure shows the failed state with Try again.
  function openManage(kind: ManageKind) {
    setManagePhase("ready");
    setManageKind(kind);
    setManageOpen(true);
  }

  function closeManage() {
    setManageOpen(false);
    setManagePhase("ready");
  }

  async function confirmManage() {
    if (!id) return;
    setManagePhase("working");
    const result =
      manageKind === "start"
        ? await startCubemeet(id)
        : manageKind === "conclude"
          ? await concludeCubemeet(id)
          : await deleteCubemeet(id);
    if (!result.ok) {
      setManagePhase("error");
      return;
    }
    setManageOpen(false);
    setManagePhase("ready");
    if (manageKind === "delete") {
      router.replace("/");
      return;
    }
    setReloadKey((key) => key + 1);
  }

  async function onCopy(value: string) {
    try {
      await Clipboard.setStringAsync(value);
      setCopied(true);
      AccessibilityInfo.announceForAccessibility("Link copied");
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      Alert.alert("Couldn\u2019t copy the link", "Try again.");
    }
  }

  if (!id || page.kind === "notFound") {
    return <ErrorFrame onBack={goBack} onRetry={onRetry} notFound />;
  }
  if (page.kind === "loading") return <LoadingFrame onBack={goBack} />;
  if (page.kind === "error") {
    return <ErrorFrame onBack={goBack} onRetry={onRetry} notFound={false} />;
  }

  const pageStatus = toPageStatus(page.cubemeet.status);
  if (pageStatus === null) {
    return <ErrorFrame onBack={goBack} onRetry={onRetry} notFound />;
  }
  const data = pageDataOf(page.cubemeet, pageStatus);

  const isCreator = page.viewerId !== null && page.viewerId === page.cubemeet.creatorId;
  // Any organizer (the creator is one) may Edit and Start. Conclude and Delete are the creator's
  // only, and nobody changes a Concluded page. When the organizers could not be read, only the
  // creator is known.
  const isOrganizer =
    isCreator ||
    (page.viewerId !== null && (page.organizers?.some((p) => p.id === page.viewerId) ?? false));
  const live = data.status !== "concluded";
  const canEdit = isOrganizer && live;
  const canStart = canEdit && data.status === "upcoming";
  const canConclude = isCreator && data.status === "ongoing";
  const canDelete = isCreator;
  // The Manage link (add and remove on screen 15) is the creator's; everyone else sees See all.
  const canManage = isCreator && live;
  const entries = organizerEntries(data, page.cubemeet.creatorId, page.organizers);

  const chip = STATUS_CHIP[data.status];
  const datesRow = formatDatesRow(data.dates);
  const hasDates = datesRow.detail !== null;
  const hasLocation = data.locationKind !== "none";
  const copyValue = data.copyValue;

  const locationRow = (
    <InfoRow
      icon={data.locationKind === "online" ? "link" : "location"}
      main={data.locationText}
      detail={data.locationDetail}
      muted={!hasLocation}
    />
  );

  const { communityId, communityName } = data;

  return (
    <PageShell
      onBack={goBack}
      onShare={onShare}
      header={
        <View className="flex-row items-start gap-3">
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              numberOfLines={3}
              className="font-heading-extrabold text-[26px] leading-8 text-on-primary"
            >
              {data.name !== "" ? data.name : "Untitled Cubemeet"}
            </Text>
            <View
              accessible
              accessibilityLabel={"Status: " + chip.label}
              className="mt-3 flex-row items-center gap-1 self-start rounded-full px-2.5 py-1"
              style={{ backgroundColor: chip.fill }}
            >
              <Ionicons name={chip.icon} size={14} color={chip.text} />
              <Text className="font-body-medium text-sm" style={{ color: chip.text }}>
                {chip.label}
              </Text>
            </View>
            {data.description !== "" ? (
              <Text
                numberOfLines={MAX_DESCRIPTION_LINES}
                className="mt-3 font-body text-base leading-6"
                style={{ color: "#FFFFFF" }}
              >
                {data.description}
              </Text>
            ) : null}
          </View>
          {data.status === "concluded" ? <ConcludedCubeArt e={52} /> : <CubeArt e={52} />}
        </View>
      }
    >
      {data.status === "concluded" ? (
        <View accessible className="flex-row items-center gap-2 px-1 pb-1">
          <Ionicons name="checkmark-circle" size={18} color={NOTE_TEXT} />
          <Text className="flex-1 font-body text-sm" style={{ color: NOTE_TEXT }}>
            {CONCLUDED_NOTE}
          </Text>
        </View>
      ) : null}

      <ManageCubemeetDialog
        visible={manageOpen}
        kind={manageKind}
        phase={managePhase}
        concludedName={live ? null : data.name !== "" ? data.name : "Untitled Cubemeet"}
        onCancel={closeManage}
        onConfirm={() => void confirmManage()}
      />

      <View style={CARD_SHADOW} className="rounded-2xl bg-card px-4 py-1">
        {hasDates ? (
          <InfoRow
            icon="calendar"
            tile={dateTileOf(data.dates)}
            main={datesRow.title}
            detail={(datesRow.detail ?? "") + zoneSuffix(data.dates)}
          />
        ) : (
          <InfoRow icon="calendar" main="Not set" muted />
        )}
        <Hairline />
        {copyValue !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Meeting link, " + copyValue + ". Double tap to copy it."}
            onPress={() => void onCopy(copyValue)}
            className="flex-row items-center active:opacity-80"
          >
            <View className="flex-1">{locationRow}</View>
            {copied ? (
              <View className="flex-row items-center gap-1">
                <Ionicons name="checkmark" size={18} color={PRIMARY} />
                <Text className="font-body-medium text-sm text-primary">Copied</Text>
              </View>
            ) : (
              <Ionicons name="copy-outline" size={20} color={PRIMARY} />
            )}
          </Pressable>
        ) : (
          locationRow
        )}
      </View>

      {canEdit ? (
        <View className="mt-4 flex-row items-center gap-3">
          <View style={{ flex: 1 }}>
            <PillButton label="Edit" icon="pencil" variant="tonal" onPress={onEdit} />
          </View>
          {canStart || canConclude ? (
            <View style={{ flex: 2 }}>
              {canStart ? (
                <PillButton
                  label="Start Cubemeet"
                  icon="play"
                  variant="primary"
                  onPress={() => openManage("start")}
                />
              ) : (
                <PillButton
                  label="Conclude Cubemeet"
                  icon="checkmark-circle"
                  variant="primary"
                  onPress={() => openManage("conclude")}
                />
              )}
            </View>
          ) : null}
        </View>
      ) : null}

      {data.status === "upcoming" ? (
        <UpcomingSignup cubemeetId={page.cubemeet.id} refreshKey={reloadKey} />
      ) : (
        <>
          <SectionHead icon="person-add" title="Registration" />
          <RegistrationCard cubemeetId={page.cubemeet.id} refreshKey={reloadKey} />

          <SectionHead icon="grid" title="Events" />
          <EventsCard cubemeetId={page.cubemeet.id} refreshKey={reloadKey} />
        </>
      )}

      <SectionHead
        icon="people"
        title="Hosted by"
        action={{
          label: canManage ? "Manage" : "See all",
          spoken: canManage ? "Manage organizers" : "See all organizers",
          onPress: () => router.push({ pathname: "/cubemeet-organizers", params: { id } }),
        }}
      />
      <View style={CARD_SHADOW} className="rounded-2xl bg-card">
        {communityName === null ? (
          <HostRow
            leading={
              <View className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10">
                <Ionicons name="people" size={22} color={PRIMARY} />
              </View>
            }
            title="Independent"
            subtitle="Not part of any community"
            onPress={null}
          />
        ) : (
          <HostRow
            leading={<CommunityEmblem name={communityName} size={44} />}
            title={communityName}
            subtitle="Community"
            onPress={() =>
              router.push({ pathname: "/communities/[id]", params: { id: communityId ?? "" } })
            }
          />
        )}
        {entries.map((entry) => (
          <View key={entry.key}>
            <View className="ml-[72px] h-px bg-ink/10" />
            <HostRow
              leading={<Avatar name={entry.name} path={entry.avatarPath} size={44} />}
              title={entry.name}
              subtitle={entry.creator ? "Creator" : "Organizer"}
              onPress={
                entry.id
                  ? () => router.push({ pathname: "/users/[id]", params: { id: entry.id ?? "" } })
                  : null
              }
            />
          </View>
        ))}
      </View>

      {canDelete ? (
        <View className="mt-10 gap-2">
          <DestructivePill
            label="Delete Cubemeet"
            icon="trash"
            working={false}
            onPress={() => openManage("delete")}
          />
          <Text className="text-center font-body text-sm text-gray-600">
            Deleting can&apos;t be undone.
          </Text>
        </View>
      ) : null}
    </PageShell>
  );
}
