import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { CommunityEmblem } from "@/features/communities/community-emblem";

import { formatCommunity } from "./community-sheet";
import { CREATE_PAGE_BG, CreateHeaderBackdrop } from "./create-header-backdrop";
import { fetchCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { formatDatesRow } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";
import { Hairline, InfoRow, PillButton, dateTileOf } from "./cubemeet-parts";

// Plain color strings (icons and styles need them). Same family as the Review step.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const NOTE_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";
const QUIET_FILL = "#E9EEFB";
const QUIET_TEXT = "#475066";
// The Upcoming chip: dark purple on pale purple (about 8 to 1), and it carries the word.
const UPCOMING_FILL = "#EDE9FE";
const UPCOMING_TEXT = "#4C2FA8";
const MIDDLE_DOT = "\u00B7";

const SHEET_RADIUS = 28;

// The success mark: a blue disc with a check, in a white ring and a pale halo. Decoration, the
// heading says what happened.
function SuccessMark() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 104,
        height: 104,
        borderRadius: 52,
        backgroundColor: "rgba(255, 255, 255, 0.28)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 84,
          height: 84,
          borderRadius: 42,
          backgroundColor: "#FFFFFF",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LinearGradient
          colors={["#1D66F5", "#0B4BE0"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="checkmark" size={44} color="#FFFFFF" />
        </LinearGradient>
      </View>
    </View>
  );
}

// Screen 06 of Phase 5: Cubemeet created (owner-approved design, picture p5-06, session 49;
// shell with NO database). The page after "Create Cubemeet" on Review: a success header, a
// summary of what was created, a quiet Events and rounds row and three actions in a fixed bottom
// bar (no close circle: the actions and the Android Back button leave the screen). View Cubemeet (screen 10) and Share (slice 4) are not built, so they only show a message.
// It is opened with router.replace, so Back does not return to the form.
export function CubemeetCreatedScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [data, setData] = useState<CubemeetRecord | null>(null);
  const [failed, setFailed] = useState(false);

  // Loads the Cubemeet that was just created.
  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    void fetchCubemeet(id).then((result) => {
      if (!active) return;
      if (result.ok) {
        setData(result.cubemeet);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function close() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/cubemeets");
    }
  }

  function onView() {
    router.replace({ pathname: "/cubemeet", params: { id: id ?? "" } });
  }

  function onShare() {
    Alert.alert("Share", "Sharing a link and a QR code is not built yet.");
  }

  if (!id || failed || !data) {
    return (
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: CREATE_PAGE_BG, paddingTop: insets.top }}
      >
        {!id || failed ? (
          <>
            <Text
              accessibilityRole="header"
              className="text-center font-heading-extrabold text-xl text-ink"
            >
              {"Couldn\u2019t load this Cubemeet"}
            </Text>
            <Text className="mt-2 text-center font-body text-base text-gray-600">
              It was created, but it could not be shown. Check your connection.
            </Text>
            <View className="mt-5 w-full max-w-[420px]">
              <PillButton
                label="Back to Cubemeets"
                onPress={close}
                variant="primary"
                icon="arrow-back"
              />
            </View>
          </>
        ) : (
          <ActivityIndicator color={PRIMARY} />
        )}
      </View>
    );
  }

  const trimmedName = data.name.trim();
  const trimmedDescription = data.description.trim();
  const locationText = formatLocation(data.location);
  const hasLocation = locationText !== "Not specified";
  const datesRow = formatDatesRow(data.dates);
  const hasDates = datesRow.detail !== null;
  const communityRow = formatCommunity(data.community);

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader showBell={false} decoration={<CreateHeaderBackdrop />}>
        <View className="mt-8 items-center">
          <SuccessMark />
        </View>
      </GradientHeader>

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -(HEADER_OVERLAP + 24),
          backgroundColor: CREATE_PAGE_BG,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2">
          <Text
            accessibilityRole="header"
            className="mt-4 text-center font-heading-extrabold text-[30px] leading-9 text-ink"
          >
            Cubemeet created
          </Text>
          <Text className="mb-4 mt-2 text-center font-body text-base text-gray-600">
            It is live as Upcoming. Everyone signed in can find it.
          </Text>

          {/* The hero card: the default cover, the status chip, the name and the description. */}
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
              <View className="px-4 pb-4 pt-3.5">
                <Text
                  numberOfLines={3}
                  className="font-heading-extrabold text-[22px] leading-7 text-ink"
                >
                  {trimmedName !== "" ? trimmedName : "Untitled Cubemeet"}
                </Text>
                {trimmedDescription !== "" ? (
                  <Text numberOfLines={3} className="mt-1 font-body text-sm text-gray-600">
                    {trimmedDescription}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {/* One card: date, location and community, in rows separated by hairlines. */}
          <View style={CARD_SHADOW} className="mt-3 rounded-2xl bg-card px-4 py-1">
            {!hasLocation && !hasDates ? (
              <InfoRow icon="calendar-outline" main="Not set" muted />
            ) : null}
            {hasDates ? (
              <InfoRow
                icon="calendar-outline"
                tile={dateTileOf(data.dates)}
                main={datesRow.title}
                detail={datesRow.detail}
              />
            ) : null}
            {hasDates && hasLocation ? <Hairline /> : null}
            {hasLocation ? (
              <InfoRow
                icon={data.location.type === "online" ? "link-outline" : "location-outline"}
                main={locationText}
                detail={locationDetail(data.location)}
              />
            ) : null}
            <Hairline />
            <View className="min-h-[56px] flex-row items-center gap-3 py-3">
              {data.community === null ? (
                <>
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    className="h-12 w-12 items-center justify-center rounded-[11px] bg-primary/10"
                  >
                    <Ionicons name="people-outline" size={22} color={PRIMARY} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-body-medium text-base text-ink">Independent</Text>
                    <Text className="font-body text-sm text-gray-600">
                      Not part of any community
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <CommunityEmblem name={communityRow.value} size={42} />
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
          </View>

          {/* Quiet and flat, like on Review: nothing to do yet, so no shadow and no action. */}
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
      </ScrollView>

      {/* Fixed actions, so they stay reachable on a small screen. */}
      <View
        className="px-4 pt-3"
        style={{
          backgroundColor: CREATE_PAGE_BG,
          paddingBottom: Math.max(insets.bottom, 12) + 4,
        }}
      >
        <View className="w-full max-w-[420px] gap-2 self-center">
          <PillButton
            label="View Cubemeet"
            onPress={onView}
            variant="primary"
            icon="arrow-forward"
          />
          <PillButton label="Share" onPress={onShare} variant="tonal" icon="share-outline" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Cubemeets"
            onPress={close}
            className="min-h-11 items-center justify-center active:opacity-70"
          >
            <Text className="font-body-medium text-base text-primary">Back to Cubemeets</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
