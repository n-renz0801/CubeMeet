import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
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
  StyleSheet,
  Text,
  View,
  type DimensionValue,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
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
import { buildPreview, formatDatesRow, type DatesValue } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";
import { Hairline, InfoRow, PillButton, dateTileOf } from "./cubemeet-parts";
import { ManageCubemeetDialog, type ManageKind, type ManagePhase } from "./manage-cubemeet-dialog";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";
import { RegistrationCard } from "./registration-card";
import { offsetLabel, offsetMinutes, wallToInstant } from "./time-zones";

// Plain color strings (icons and styles need them). Same family as Review and Created.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
// Pale red behind the error text: the error color on it is about 4.9 to 1.
const ERROR_FILL = "#FDECEC";
const NOTE_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";
const QUIET_FILL = "#E9EEFB";
const QUIET_TEXT = "#475066";
const BONE = "#DDE5F7";
const BONE_ON_BLUE = "rgba(255, 255, 255, 0.25)";
const COPIED_MS = 2000;
// Space between the title row (back and share circles) and the name block in the header.
const NAME_GAP = 16;
// Height of the fade from blue to the page color under the header text. The first card sits in it.
const FADE = 72;
// The header: deep cobalt behind the text (white on the last blue is about 5 to 1), then the fade.
const HEADER_COLORS = [
  "#0B4BE0",
  "#1D5CEB",
  "#2F6BF2",
  "#8FB3FB",
  "#DCE8FF",
  CREATE_PAGE_BG,
] as const;
const MAX_DESCRIPTION_LINES = 5;
// The concluded look: the same header with a deeper navy behind the text, a paler fade (so the
// note below stays readable on it) and a laurel wreath around the cube.
type HeaderColors = readonly [string, string, string, string, string, string];
const CONCLUDED_HEADER_COLORS: HeaderColors = [
  "#0B1B5E",
  "#12308F",
  "#1B3FB8",
  "#B4C3F0",
  "#E3E9FA",
  CREATE_PAGE_BG,
];
const NOTE_TEXT = "#2B3566";
const CONCLUDED_NOTE = "This Cubemeet is concluded and can\u2019t be changed.";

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
  upcoming: { label: "Upcoming", icon: "time-outline", fill: "#EDE9FE", text: "#4C2FA8" },
  ongoing: { label: "Ongoing", icon: "play-circle-outline", fill: "#D5F5EA", text: "#0B6B55" },
  concluded: {
    label: "Concluded",
    icon: "checkmark-circle-outline",
    fill: "#E5E7EB",
    text: "#374151",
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
  // An optional link at the right end of the heading (Manage or See all on Organizers).
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View className="mb-2 mt-6 flex-row items-center gap-2">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label + " " + title.toLowerCase()}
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

// A white 44 px circle with a navy icon, for the two actions in the title row.
function HeaderCircle({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={2}
      className="h-11 w-11 items-center justify-center rounded-full bg-white active:bg-white/90"
    >
      <Ionicons name={icon} size={24} color={NAVY} />
    </Pressable>
  );
}

// The header and the page body that every frame (ready, loading, error) shares. The header is its
// own gradient (not the shared GradientHeader): cobalt behind the text, then a long fade to the
// page color, with frosted squares behind. The container's height is measured so the blue ends
// exactly under the text, however long the name or the description is.
function PageShell({
  onBack,
  onShare,
  header,
  colors,
  children,
}: {
  onBack: () => void;
  onShare?: () => void;
  header?: ReactNode;
  colors?: HeaderColors;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);

  const blueEnd = height - FADE;
  const measured = height > FADE * 2;
  const locations: [number, number, number, number, number, number] = measured
    ? [
        0,
        (blueEnd * 0.5) / height,
        blueEnd / height,
        (blueEnd + FADE * 0.4) / height,
        (blueEnd + FADE * 0.75) / height,
        1,
      ]
    : [0, 0.2, 0.4, 0.6, 0.8, 1];

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <View
        onLayout={(event) => setHeight(Math.round(event.nativeEvent.layout.height))}
        style={{ paddingTop: insets.top + 8, paddingBottom: FADE, overflow: "hidden" }}
      >
        <LinearGradient
          colors={colors ?? HEADER_COLORS}
          locations={locations}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <FrostedSquares />
        <View className="w-full max-w-[420px] self-center px-5">
          <View className="flex-row items-center justify-between">
            <HeaderCircle icon="arrow-back" label="Back" onPress={onBack} />
            {onShare ? <HeaderCircle icon="share-outline" label="Share" onPress={onShare} /> : null}
          </View>
          {header ? <View style={{ marginTop: NAME_GAP }}>{header}</View> : null}
        </View>
      </View>
      <ScrollView
        className="flex-1"
        style={{ marginTop: -(FADE / 2) }}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 12) + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2 pt-1">{children}</View>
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
        <View className="mb-2 mt-6 flex-row items-center gap-2">
          <Bone width={18} height={18} radius={5} />
          <Bone width={140} height={16} />
        </View>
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
        <Ionicons name="alert-circle-outline" size={36} color={ERROR} />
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

function OrganizerRow({ entry }: { entry: OrganizerEntry }) {
  const profileId = entry.id;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        entry.name +
        (entry.creator ? ", creator" : ", organizer") +
        (profileId ? ". Opens the profile." : "")
      }
      disabled={profileId === null}
      onPress={() => {
        if (profileId) router.push({ pathname: "/users/[id]", params: { id: profileId } });
      }}
      className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:opacity-80"
    >
      <Avatar name={entry.name} path={entry.avatarPath} size={44} />
      <Text numberOfLines={2} className="flex-1 font-body-medium text-base text-ink">
        {entry.name}
      </Text>
      {entry.creator ? (
        <View
          className="rounded-full px-2.5 py-1"
          style={{ backgroundColor: NOTE_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
        >
          <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
            Creator
          </Text>
        </View>
      ) : null}
      {profileId ? <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} /> : null}
    </Pressable>
  );
}

// Screen 11 (session 57, shell): the creator of an Upcoming or Ongoing Cubemeet also sees a card
// with Edit and Start (Upcoming) or Conclude (Ongoing), and a quiet red Delete row at the bottom.
// The buttons only show a message until screens 12 and 13 exist.

// Screen 10 of Phase 5: the Cubemeet page, visitor and participant view (owner picture p5-10 and
// the written brief, session 54, shell with sample data and NO database). Query-parameter route
// `/cubemeet?id=...`. The header is a cobalt-to-pale gradient with frosted squares and a 3D cube:
// a white back circle at the left and a white Share circle at the right, then the name, the
// status chip and the short description (when there is one). Below sit Where and when,
// Community, Organizers and two quiet "Added later" rows (Events and rounds, Participants, both
// Phase 7). Taps: the online link copies, the community opens its page, an organizer opens the
// profile, both by id.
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
      router.replace("/(tabs)/cubemeets");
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
      router.replace("/(tabs)/cubemeets");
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
  const canDelete = isCreator && live;
  // The Manage link (add and remove on screen 15) is the creator's; everyone else sees See all.
  const canManage = isCreator && live;
  const entries = organizerEntries(data, page.cubemeet.creatorId, page.organizers);

  const chip = STATUS_CHIP[data.status];
  const datesRow = formatDatesRow(data.dates);
  const hasDates = datesRow.detail !== null;
  const preview = buildPreview(data.dates);
  const zoneNote =
    preview.kind === "ready"
      ? "On this phone: " + preview.dateLine + ", " + preview.timeLine
      : null;
  const hasLocation = data.locationKind !== "none";
  const copyValue = data.copyValue;

  const locationRow = (
    <InfoRow
      icon={data.locationKind === "online" ? "link-outline" : "location-outline"}
      main={data.locationText}
      detail={data.locationDetail}
      muted={!hasLocation}
    />
  );

  return (
    <PageShell
      onBack={goBack}
      onShare={onShare}
      colors={data.status === "concluded" ? CONCLUDED_HEADER_COLORS : undefined}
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
          <Ionicons name="checkmark-circle-outline" size={18} color={NOTE_TEXT} />
          <Text className="flex-1 font-body text-sm" style={{ color: NOTE_TEXT }}>
            {CONCLUDED_NOTE}
          </Text>
        </View>
      ) : null}

      {canEdit ? (
        <View style={CARD_SHADOW} className="rounded-2xl bg-card p-3">
          <View className="flex-row items-center gap-2">
            <View style={{ flex: 1 }}>
              <PillButton label="Edit" icon="pencil-outline" variant="tonal" onPress={onEdit} />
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
                    icon="checkmark-circle-outline"
                    variant="primary"
                    onPress={() => openManage("conclude")}
                  />
                )}
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      <ManageCubemeetDialog
        visible={manageOpen}
        kind={manageKind}
        phase={managePhase}
        onCancel={closeManage}
        onConfirm={() => void confirmManage()}
      />

      <SectionHead icon="person-add" title="Registration" />
      <RegistrationCard cubemeetId={page.cubemeet.id} refreshKey={reloadKey} />

      <SectionHead icon="calendar" title="Where and when" />
      <View style={CARD_SHADOW} className="rounded-2xl bg-card px-4 py-1">
        {hasDates ? (
          <InfoRow
            icon="calendar-outline"
            tile={dateTileOf(data.dates)}
            main={datesRow.title}
            detail={(datesRow.detail ?? "") + zoneSuffix(data.dates)}
          />
        ) : (
          <InfoRow icon="calendar-outline" main="Not set" muted />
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
        {zoneNote ? (
          <View className="mb-3 flex-row items-start gap-2 px-1">
            <Ionicons name="time-outline" size={18} color={QUIET_TEXT} style={{ marginTop: 1 }} />
            <Text className="flex-1 font-body text-sm text-gray-600">{zoneNote}</Text>
          </View>
        ) : null}
      </View>

      <SectionHead icon="people" title="Community" />
      <View style={CARD_SHADOW} className="rounded-2xl bg-card">
        {data.communityName === null ? (
          <View className="min-h-[68px] flex-row items-center gap-3 px-4 py-3">
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10"
            >
              <Ionicons name="people-outline" size={22} color={PRIMARY} />
            </View>
            <View className="flex-1">
              <Text className="font-body-medium text-base text-ink">Independent</Text>
              <Text className="font-body text-sm text-gray-600">Not part of any community</Text>
            </View>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Community, " + data.communityName + ". Opens the community."}
            onPress={() =>
              router.push({ pathname: "/communities/[id]", params: { id: data.communityId ?? "" } })
            }
            className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:opacity-80"
          >
            <CommunityEmblem name={data.communityName} size={44} />
            <Text numberOfLines={2} className="flex-1 font-body-medium text-base text-ink">
              {data.communityName}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
          </Pressable>
        )}
      </View>

      <SectionHead
        icon="person"
        title="Organizers"
        action={{
          label: canManage ? "Manage" : "See all",
          onPress: () => router.push({ pathname: "/cubemeet-organizers", params: { id } }),
        }}
      />
      <View style={CARD_SHADOW} className="rounded-2xl bg-card">
        {entries.map((entry, index) => (
          <View key={entry.key}>
            {index > 0 ? <View className="ml-[72px] h-px bg-ink/10" /> : null}
            <OrganizerRow entry={entry} />
          </View>
        ))}
      </View>

      {/* Quiet and flat: nothing to do yet (Phase 7), so no shadow and no action. */}
      <View
        className="mt-4 px-4"
        style={{ backgroundColor: QUIET_FILL, borderRadius: 16, borderCurve: "continuous" }}
      >
        <View
          accessible
          accessibilityLabel="Events and rounds, added later"
          className="min-h-[56px] flex-row items-center gap-3 py-3"
        >
          <Ionicons name="grid-outline" size={22} color={QUIET_TEXT} />
          <Text className="flex-1 font-body-medium text-base" style={{ color: QUIET_TEXT }}>
            Events and rounds
          </Text>
          <Text className="font-body text-sm" style={{ color: QUIET_TEXT }}>
            Added later
          </Text>
        </View>
        <View className="h-px bg-ink/10" />
        <View
          accessible
          accessibilityLabel="Participants, added later"
          className="min-h-[56px] flex-row items-center gap-3 py-3"
        >
          <Ionicons name="people-outline" size={22} color={QUIET_TEXT} />
          <Text className="flex-1 font-body-medium text-base" style={{ color: QUIET_TEXT }}>
            Participants
          </Text>
          <Text className="font-body text-sm" style={{ color: QUIET_TEXT }}>
            Added later
          </Text>
        </View>
      </View>

      {canDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete Cubemeet"
          onPress={() => openManage("delete")}
          className="mt-8 min-h-11 flex-row items-center justify-center gap-2 active:opacity-70"
        >
          <Ionicons name="trash-outline" size={20} color={ERROR} />
          <Text className="font-body-medium text-base" style={{ color: ERROR }}>
            Delete Cubemeet
          </Text>
        </Pressable>
      ) : null}
    </PageShell>
  );
}
