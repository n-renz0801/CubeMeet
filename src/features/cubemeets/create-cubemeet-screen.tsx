import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import {
  CommunitySheet,
  DEFAULT_COMMUNITY,
  formatCommunity,
  type CommunityChoice,
} from "./community-sheet";
import { CREATE_PAGE_BG, CreateHeaderBackdrop } from "./create-header-backdrop";
import { CreateStepIndicator } from "./create-step-indicator";
import { DEFAULT_DATES, formatDatesRow, type DatesValue } from "./dates-model";
import { DatesSheet } from "./dates-sheet";
import {
  DEFAULT_LOCATION,
  LocationSheet,
  formatLocation,
  type LocationValue,
} from "./location-sheet";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const GRAY = "#5B6478";
const ERROR = "#C62828";
// The input boxes copy the reference picture: a pale blue fill. The border is darker than the
// picture's (about 3.4 to 1 on white) so the box stays visible, as the owner's text-field rule
// asks (a visible border, non-text contrast of 3 to 1).
const FIELD_FILL = "#F5F7FF";
const FIELD_BORDER = "#C3CDEE";

// A soft, wide, blurred drop shadow in the header navy, with no outline (owner request, 9 Dec
// 2026). It uses the `boxShadow` style (React Native 0.76 and newer), which blurs on Android too,
// unlike `elevation`. Offset 8, blur 32, 8 percent. To make it fainter, lower the last number.
const CARD_SHADOW = {
  boxShadow: "0px 4px 8px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;

const SHEET_RADIUS = 28;

// Shell placeholders: the PRD gives no limits for the name or the description, so these are NOT
// confirmed (the picture shows 100 and 500). Decide them at the build.
const NAME_MAX = 100;
const TEXT_MAX = 500;

// The muted detail line under the Location value: the address when a venue name is the value,
// "Physical" when the value is only a venue or an address, the meeting link for an online
// Cubemeet. Nothing when there is nothing more to say.
function locationDetail(value: LocationValue): string | null {
  if (value.type === "physical") {
    const venue = value.venue.trim();
    const address = value.address.trim();
    if (venue !== "" && address !== "") return address;
    return venue !== "" || address !== "" ? "Physical" : null;
  }
  if (value.type === "online") {
    const link = value.link.trim();
    return link !== "" ? link : null;
  }
  return null;
}

// A group: a small primary icon and a heading above a white card.
function Group({
  icon,
  title,
  compact = false,
  children,
}: {
  icon: string;
  title: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <View className="mt-6">
      <View className="mb-2 flex-row items-center gap-2">
        <Ionicons name={icon as "create-outline"} size={18} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View
        style={CARD_SHADOW}
        className={compact ? "rounded-2xl bg-card px-4 py-1" : "rounded-2xl bg-card p-4"}
      >
        {children}
      </View>
    </View>
  );
}

// A labelled text box in the style of the reference picture: pale fill, visible border, the
// character counter inside the box for the tall field and under it for the name.
function LabelledInput({
  label,
  value,
  onChangeText,
  max,
  multiline = false,
  error,
  required = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  max: number;
  multiline?: boolean;
  error?: string | null;
  required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const counter = value.length + "/" + max;

  return (
    <View>
      <Text className="mb-1 font-body-medium text-sm text-ink">{label}</Text>
      <View
        style={{
          backgroundColor: FIELD_FILL,
          borderRadius: 10,
          borderCurve: "continuous",
          borderWidth: focused || hasError ? 2 : 1,
          borderColor: hasError ? ERROR : focused ? PRIMARY : FIELD_BORDER,
        }}
      >
        <TextInput
          accessibilityLabel={required ? label + ", required" : label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={max}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          autoCapitalize={multiline ? "sentences" : "words"}
          returnKeyType={multiline ? "default" : "next"}
          className={
            multiline
              ? "min-h-[104px] px-3.5 pb-8 pt-3 font-body text-base text-ink"
              : "h-12 px-3.5 py-0 font-body text-base text-ink"
          }
        />
        {multiline ? (
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute bottom-2 right-3 font-body text-sm text-gray-600"
          >
            {counter}
          </Text>
        ) : null}
      </View>
      {error ? (
        <View className="mt-1.5 flex-row items-start gap-1.5">
          <Ionicons name="alert-circle-outline" size={16} color={ERROR} style={{ marginTop: 2 }} />
          <Text className="flex-1 font-body text-sm text-error">{error}</Text>
        </View>
      ) : null}
      {!multiline ? (
        <Text className="mt-1.5 text-right font-body text-sm text-gray-600">{counter}</Text>
      ) : null}
    </View>
  );
}

// The little calendar tile of a set date: the start month over the start day.
type DateTile = { month: string; day: string };

function dateTileOf(value: DatesValue): DateTile | null {
  const date = value.startDate ?? value.endDate;
  if (!date) return null;
  const noon = Date.UTC(date.y, date.m - 1, date.d, 12);
  return {
    month: new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(noon),
    day: String(date.d),
  };
}

// A tappable row that opens a picker and then shows the chosen value. Three levels: a small gray
// caption (the field name), the value in medium weight (gray while nothing is set), and an
// optional muted detail line. A row with a `tile` shows a calendar tile instead of the icon.
function FormRow({
  icon,
  label,
  value,
  detail,
  isSet = true,
  tile,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  detail?: string | null;
  isSet?: boolean;
  tile?: DateTile | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + value + (detail ? ", " + detail : "")}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-3 py-2 active:opacity-80"
    >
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
          <Ionicons name={icon as "location-outline"} size={22} color={PRIMARY} />
        )}
      </View>
      <View className="flex-1">
        <Text className="font-body text-sm text-gray-600">{label}</Text>
        <Text
          numberOfLines={1}
          className={
            isSet ? "font-body-medium text-base text-ink" : "font-body text-base text-gray-600"
          }
        >
          {value}
        </Text>
        {detail ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            {detail}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={GRAY} />
    </Pressable>
  );
}

function Divider() {
  return <View className="ml-[60px] h-px bg-ink/10" />;
}

// The cover image row. Choosing a picture is slice 5, so for now it only shows the default image.
// The default image itself is still an open design question: this is a plain placeholder.
function CoverImageBlock() {
  return (
    <View
      accessible
      accessibilityLabel="Cover image, default image. Choosing your own comes later."
      className="mt-3 pb-3"
    >
      <Text className="font-body-medium text-base text-ink">Cover image</Text>
      <LinearGradient
        colors={["#DCE8FF", "#9CC0FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          marginTop: 8,
          height: 96,
          borderRadius: 10,
          borderCurve: "continuous",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="cube-outline" size={44} color={NAVY} />
      </LinearGradient>
      <Text className="mt-2 font-body text-sm text-gray-600">
        Default image. Choosing your own comes later.
      </Text>
    </View>
  );
}

// Screen 02 of Phase 5: Create Cubemeet, Basic Details (picture p5-02, shell with local state and
// NO database). Three groups: Details (name, description), Where and when, Extras (community,
// cover image), then one primary Next. Name is the only required field. Next works with only the
// name filled in. The Location row opens the Location bottom sheet (screen 03), the Dates and
// time zone row opens the Dates and time zone bottom sheet (screen 04) and the Community row
// opens the Community bottom sheet (screen 04b); each then shows the chosen value. The autosave
// chip and the Additional notes field were removed on the owner's request (9 Dec 2026, session
// 44). The rows have three levels (caption, value, detail) and a date tile once dates are set
// (owner approved, 9 Dec 2026, session 46).
export function CreateCubemeetScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationValue>(DEFAULT_LOCATION);
  const [locationOpen, setLocationOpen] = useState(false);
  const [dates, setDates] = useState<DatesValue>(DEFAULT_DATES);
  const [datesOpen, setDatesOpen] = useState(false);
  const [community, setCommunity] = useState<CommunityChoice>(DEFAULT_COMMUNITY);
  const [communityOpen, setCommunityOpen] = useState(false);
  const datesRow = formatDatesRow(dates);
  const locationText = formatLocation(location);
  const communityRow = formatCommunity(community);

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function onNext() {
    if (name.trim() === "") {
      setNameError("Enter a name to continue.");
      return;
    }
    Alert.alert("Events", "This step is not built yet.");
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader
        title="Create Cubemeet"
        paleBell
        onBack={() => router.back()}
        decoration={<CreateHeaderBackdrop />}
      >
        <View className="mt-8">
          <CreateStepIndicator current={0} />
        </View>
      </GradientHeader>

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -(HEADER_OVERLAP + 8),
          backgroundColor: CREATE_PAGE_BG,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2">
          <Group icon="create-outline" title="Details">
            <View className="gap-2">
              <LabelledInput
                label="Cubemeet name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setNameError(null);
                }}
                max={NAME_MAX}
                error={nameError}
                required
              />
              <LabelledInput
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                max={TEXT_MAX}
                multiline
              />
            </View>
          </Group>

          <Group icon="location-outline" title="Where and when" compact>
            <FormRow
              icon="location-outline"
              label="Location"
              value={locationText}
              detail={locationDetail(location)}
              isSet={locationText !== "Not specified"}
              onPress={() => setLocationOpen(true)}
            />
            <Divider />
            <FormRow
              icon="calendar-outline"
              label="Dates and time zone"
              value={datesRow.title}
              detail={datesRow.detail}
              isSet={datesRow.detail !== null}
              tile={dateTileOf(dates)}
              onPress={() => setDatesOpen(true)}
            />
          </Group>

          <Group icon="sparkles-outline" title="Extras" compact>
            <FormRow
              icon="people-outline"
              label="Community"
              value={communityRow.value}
              detail={communityRow.detail}
              onPress={() => setCommunityOpen(true)}
            />
            <Divider />
            <CoverImageBlock />
          </Group>
        </View>
      </ScrollView>

      <View
        className="px-4 pt-3"
        style={{
          backgroundColor: CREATE_PAGE_BG,
          paddingBottom: Math.max(insets.bottom, 12) + 4,
        }}
      >
        <View className="w-full max-w-[420px] self-center">
          <Button label="Next" onPress={onNext} />
        </View>
      </View>

      <LocationSheet
        visible={locationOpen}
        initial={location}
        onClose={() => setLocationOpen(false)}
        onConfirm={(value) => {
          setLocation(value);
          setLocationOpen(false);
        }}
      />

      <DatesSheet
        visible={datesOpen}
        initial={dates}
        onClose={() => setDatesOpen(false)}
        onConfirm={(value) => {
          setDates(value);
          setDatesOpen(false);
        }}
      />

      <CommunitySheet
        visible={communityOpen}
        initial={community}
        onClose={() => setCommunityOpen(false)}
        onConfirm={(choice) => {
          setCommunity(choice);
          setCommunityOpen(false);
        }}
      />
    </View>
  );
}
