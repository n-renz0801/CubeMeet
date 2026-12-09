import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState, type ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { CommunityEmblem } from "@/features/communities/community-emblem";

import { formatCommunity, type CommunityChoice } from "./community-sheet";
import { setCreatedCubemeet } from "./created-cubemeet-store";
import { buildPreview, formatDatesRow, type DatesValue } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation, type LocationValue } from "./location-sheet";

// Plain color strings (icons and styles need them). Same family as the other Create screens.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK_BLUE = "#0B1F66";
const ERROR = "#C62828";
// Pale red behind the error line: the error color on it is about 4.9 to 1.
const ERROR_FILL = "#FDECEC";
const NOTE_FILL = "#F5F7FF";
const NOTICE_FILL = "#E3EAFB";
const QUIET_FILL = "#E9EEFB";
const QUIET_TEXT = "#475066";
const TAG_BORDER = "#C3CDEE";
// The Upcoming chip: dark purple on pale purple (about 8 to 1), and it carries the word.
const UPCOMING_FILL = "#EDE9FE";
const UPCOMING_TEXT = "#4C2FA8";
const MIDDLE_DOT = "\u00B7";

type IconName = ComponentProps<typeof Ionicons>["name"];

// Shell preview switch (no database yet): "ready" is the normal screen, "creating" the loading
// frame (buttons disabled, summary dimmed) and "error" the failed frame. The complete and the
// minimal frames of the picture come from what was typed on step 1. Keep it "ready".
export type ReviewShellState = "ready" | "creating" | "error";
const REVIEW_SHELL_STATE = "ready" as ReviewShellState;

const ERROR_TEXT = "Could not create the Cubemeet. Try again.";
const DRAFT_ERROR_TEXT = "Couldn't save the draft. Try again.";

// The same little calendar tile as the Create rows: the start month over the start day.
export function dateTileOf(value: DatesValue): { month: string; day: string } | null {
  const date = value.startDate ?? value.endDate;
  if (!date) return null;
  const noon = Date.UTC(date.y, date.m - 1, date.d, 12);
  return {
    month: new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(noon),
    day: String(date.d),
  };
}

// A group heading: a small primary icon, the heading and an "Edit" action (44 px touch area,
// spoken as "Edit <heading>"). The style of the headings on the first step.
function GroupHead({
  icon,
  title,
  onEdit,
  disabled,
}: {
  icon: IconName;
  title: string;
  onEdit: () => void;
  disabled: boolean;
}) {
  return (
    <View className="mb-2 mt-6 flex-row items-center gap-2">
      <Ionicons name={icon} size={18} color={PRIMARY} />
      <Text accessibilityRole="header" className="flex-1 font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Edit " + title}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onEdit}
        className="min-h-11 min-w-11 items-end justify-center active:opacity-70"
      >
        <Text className="font-body-medium text-sm text-primary">Edit</Text>
      </Pressable>
    </View>
  );
}

// One row of a card: a 48 px tile (a calendar tile or an icon), the main line and a muted detail.
export function InfoRow({
  icon,
  tile,
  main,
  detail,
  muted = false,
}: {
  icon: IconName;
  tile?: { month: string; day: string } | null;
  main: string;
  detail?: string | null;
  muted?: boolean;
}) {
  return (
    <View className="min-h-[56px] flex-row items-center gap-3 py-3">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-12 w-12 items-center justify-center rounded-[11px] bg-primary/10"
      >
        {tile ? (
          <>
            <Text className="font-body-medium text-xs leading-4 text-primary">{tile.month}</Text>
            <Text className="font-heading-extrabold text-xl leading-6 text-primary">
              {tile.day}
            </Text>
          </>
        ) : (
          <Ionicons name={icon} size={22} color={PRIMARY} />
        )}
      </View>
      <View className="flex-1">
        <Text
          numberOfLines={2}
          className={
            muted ? "font-body text-base text-gray-600" : "font-body-medium text-base text-ink"
          }
        >
          {main}
        </Text>
        {detail ? (
          <Text numberOfLines={2} className="font-body text-sm text-gray-600">
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function Hairline() {
  return <View className="ml-[60px] h-px bg-ink/10" />;
}

// A fully rounded button. "primary" is the gradient pill of the sheets, "tonal" a pale blue pill.
// It can show a spinner next to its label while loading. Not the shared Button (that one has 8 px
// corners and hides its label while loading).
export function PillButton({
  label,
  onPress,
  variant,
  icon,
  loading = false,
  disabled = false,
  grow = false,
}: {
  label: string;
  onPress: () => void;
  variant: "primary" | "tonal";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  grow?: boolean;
}) {
  const primary = variant === "primary";
  const color = primary ? "#FFFFFF" : PRIMARY;
  const inactive = loading || disabled;
  const content = (
    <View className="flex-row items-center justify-center gap-2">
      {loading ? (
        <ActivityIndicator color={color} />
      ) : icon ? (
        <Ionicons name={icon} size={20} color={color} />
      ) : null}
      <Text className="font-body-medium text-base" style={{ color }}>
        {label}
      </Text>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={inactive ? undefined : onPress}
      className="active:opacity-90"
      style={{
        borderRadius: 999,
        overflow: "hidden",
        flex: grow ? 1 : undefined,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {primary ? (
        <LinearGradient
          colors={[NAVY, "#2F5FE0"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          className="bg-primary/10"
          style={{
            minHeight: 48,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

// Screen 05 of Phase 5: Review (picture p5-05 and the owner-approved chat mockup, session 48,
// shell with local state and NO database). The step is the content of the Create screen's scroll
// area; the header and the step indicator belong to the screen. A hero card leads (cover, the
// Upcoming chip, the name), then Where and when, Community, a quiet Events and rounds row, the
// notice and the buttons. Create and Save draft only show a message for now.
export function ReviewStep({
  name,
  description,
  location,
  dates,
  community,
  onEdit,
  onBack,
  onSaveDraft,
  draftPhase,
}: {
  name: string;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  community: CommunityChoice;
  // "Edit" returns to Basic Details; "Back" goes to the step before Review.
  onEdit: () => void;
  onBack: () => void;
  // Save draft: the screen saves (shell: a fake save) and leaves; `draftPhase` is its state.
  onSaveDraft: () => void;
  draftPhase: "ready" | "saving" | "error";
}) {
  const insets = useSafeAreaInsets();
  const state = REVIEW_SHELL_STATE;
  const creating = state === "creating";
  const saving = draftPhase === "saving";
  const [hint, setHint] = useState<string | null>(null);
  const message =
    hint ?? (state === "error" ? ERROR_TEXT : draftPhase === "error" ? DRAFT_ERROR_TEXT : null);

  const trimmedName = name.trim();
  const trimmedDescription = description.trim();
  const locationText = formatLocation(location);
  const hasLocation = locationText !== "Not specified";
  const datesRow = formatDatesRow(dates);
  const hasDates = datesRow.detail !== null;
  const communityRow = formatCommunity(community);

  // How other people see the time: the phone's zone stands in for the viewer, as on the Dates
  // sheet. A different offset gives the phone's reading; an equal one gives the general note.
  const preview = buildPreview(dates);
  let zoneNote: string | null = null;
  if (preview.kind === "ready") {
    zoneNote =
      preview.original !== null
        ? "On this phone: " + preview.dateLine + ", " + preview.timeLine
        : "People in other time zones see this in their own local time.";
  }

  function onCreate() {
    if (trimmedName === "") {
      setHint("Enter a name to continue.");
      return;
    }
    setHint(null);
    setCreatedCubemeet({
      name: trimmedName,
      description: trimmedDescription,
      location,
      dates,
      community,
    });
    router.replace("/cubemeet-created");
  }

  function onSaveDraftPress() {
    setHint(null);
    onSaveDraft();
  }

  return (
    <View className="w-full max-w-[420px] self-center px-4 pb-2">
      <Text className="mb-3 mt-5 font-body text-sm text-gray-600">
        Check the details. You can still change them later.
      </Text>

      <View className={creating ? "opacity-60" : undefined}>
        {/* The hero card: cover, status chip, name, description and the Edit action. */}
        <View style={CARD_SHADOW} className="rounded-2xl bg-card">
          <View style={{ borderRadius: 16, overflow: "hidden" }}>
            <LinearGradient
              colors={["#DCE8FF", "#9CC0FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ height: 104, alignItems: "center", justifyContent: "center" }}
            >
              <View
                accessible
                accessibilityLabel="Cover image, default image"
                className="items-center justify-center"
              >
                <Ionicons name="cube-outline" size={44} color={NAVY} />
              </View>
              <View
                accessible
                accessibilityLabel="Status: Upcoming"
                className="absolute left-3 top-3 flex-row items-center gap-1 rounded-full px-2.5 py-1"
                style={{ backgroundColor: UPCOMING_FILL }}
              >
                <Ionicons name="time-outline" size={14} color={UPCOMING_TEXT} />
                <Text className="font-body-medium text-sm" style={{ color: UPCOMING_TEXT }}>
                  Upcoming
                </Text>
              </View>
            </LinearGradient>
            <View className="flex-row items-start gap-3 px-4 pb-4 pt-3.5">
              <View className="flex-1">
                {trimmedName !== "" ? (
                  <Text
                    numberOfLines={3}
                    className="font-heading-extrabold text-[22px] leading-7 text-ink"
                  >
                    {trimmedName}
                  </Text>
                ) : (
                  <Text className="font-heading-extrabold text-[22px] leading-7 text-gray-600">
                    Untitled Cubemeet
                  </Text>
                )}
                {trimmedDescription !== "" ? (
                  <Text numberOfLines={3} className="mt-1 font-body text-sm text-gray-600">
                    {trimmedDescription}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit details"
                accessibilityState={{ disabled: creating }}
                disabled={creating}
                onPress={onEdit}
                className="min-h-11 flex-row items-center gap-1.5 bg-primary/10 px-4 active:bg-primary/20"
                style={{ borderRadius: 10, borderCurve: "continuous" }}
              >
                <Ionicons name="pencil-outline" size={16} color={PRIMARY} />
                <Text className="font-body-medium text-sm text-primary">Edit</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <GroupHead
          icon="location-outline"
          title="Where and when"
          onEdit={onEdit}
          disabled={creating}
        />
        <View style={CARD_SHADOW} className="rounded-2xl bg-card px-4 py-1">
          {!hasLocation && !hasDates ? (
            <InfoRow icon="calendar-outline" main="Not set" muted />
          ) : null}
          {hasDates ? (
            <InfoRow
              icon="calendar-outline"
              tile={dateTileOf(dates)}
              main={datesRow.title}
              detail={datesRow.detail}
            />
          ) : null}
          {hasDates && hasLocation ? <Hairline /> : null}
          {hasLocation ? (
            <InfoRow
              icon={location.type === "online" ? "link-outline" : "location-outline"}
              main={locationText}
              detail={locationDetail(location)}
            />
          ) : null}
          {hasDates && zoneNote ? (
            <View
              className="mb-3 flex-row items-start gap-2 px-3 py-2.5"
              style={{ backgroundColor: NOTE_FILL, borderRadius: 10, borderCurve: "continuous" }}
            >
              <Ionicons name="earth-outline" size={18} color={NAVY} style={{ marginTop: 1 }} />
              <Text className="flex-1 font-body text-sm text-gray-600">{zoneNote}</Text>
            </View>
          ) : null}
        </View>

        <GroupHead icon="people-outline" title="Community" onEdit={onEdit} disabled={creating} />
        <View
          style={CARD_SHADOW}
          className="min-h-[68px] flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3"
        >
          {community === null ? (
            <>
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
            </>
          ) : (
            <>
              <CommunityEmblem name={communityRow.value} size={44} />
              <Text numberOfLines={2} className="flex-1 font-body-medium text-base text-ink">
                {communityRow.value}
              </Text>
              <View
                accessible
                accessibilityLabel={"Your role: " + communityRow.detail}
                className="rounded-full px-2.5 py-1"
                style={{ backgroundColor: NOTE_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
              >
                <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
                  {communityRow.detail}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Quiet and flat: nothing to edit yet, so no shadow and no action. */}
        <View
          accessible
          accessibilityLabel={"Events and rounds " + MIDDLE_DOT + " added later"}
          className="mt-3 min-h-[56px] flex-row items-center gap-3 px-4 py-3"
          style={{ backgroundColor: QUIET_FILL, borderRadius: 16, borderCurve: "continuous" }}
        >
          <Ionicons name="grid-outline" size={22} color={QUIET_TEXT} />
          <Text className="flex-1 font-body-medium text-base" style={{ color: QUIET_TEXT }}>
            Events and rounds
          </Text>
          <Text className="font-body text-sm" style={{ color: QUIET_TEXT }}>
            Added later
          </Text>
        </View>
      </View>

      <View
        className="mt-5 flex-row items-start gap-2.5 px-3 py-3"
        style={{ backgroundColor: NOTICE_FILL, borderRadius: 10, borderCurve: "continuous" }}
      >
        <Ionicons name="rocket-outline" size={20} color={NAVY} style={{ marginTop: 1 }} />
        <Text className="flex-1 font-body text-sm" style={{ color: INK_BLUE }}>
          Your Cubemeet goes live right away as Upcoming. Everyone signed in can find it.
        </Text>
      </View>

      {message ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="mt-3 flex-row items-center gap-2 px-3 py-2.5"
          style={{ backgroundColor: ERROR_FILL, borderRadius: 10, borderCurve: "continuous" }}
        >
          <Ionicons name="alert-circle" size={20} color={ERROR} />
          <Text className="flex-1 font-body text-sm" style={{ color: ERROR }}>
            {message}
          </Text>
        </View>
      ) : null}

      <View className="mt-4 gap-2" style={{ marginBottom: Math.max(insets.bottom, 12) }}>
        <PillButton
          label={creating ? "Creating\u2026" : "Create Cubemeet"}
          onPress={onCreate}
          variant="primary"
          icon="checkmark-circle-outline"
          loading={creating}
          disabled={saving}
        />
        <View className="flex-row gap-2">
          <PillButton
            label="Back"
            onPress={onBack}
            variant="tonal"
            icon="arrow-back"
            disabled={creating || saving}
            grow
          />
          <PillButton
            label={saving ? "Saving\u2026" : "Save draft"}
            onPress={onSaveDraftPress}
            variant="tonal"
            loading={saving}
            disabled={creating}
            grow
          />
        </View>
      </View>
    </View>
  );
}
