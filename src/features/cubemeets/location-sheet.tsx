import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ComponentProps } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CREATE_PAGE_BG } from "./create-header-backdrop";

// Plain color strings (icons and styles need them). Same family as the Create Cubemeet screen.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK_BLUE = "#0B1F66";
const GRAY = "#5B6478";
const ERROR = "#C62828";
const TRACK_FILL = "#E3EAFB";
const FIELD_FILL = "#EEF2FF";
// The reference picture's pale, subtle border (about 1.6 to 1 on white), chosen by the owner
// over the stricter 3 to 1 rule (9 Dec 2026). Focus and error outlines stay 2 px.
const FIELD_BORDER = "#C3CDEE";
const CALLOUT_FILL = "#E3EAFB";
const CARD_SHADOW = { boxShadow: "0px 6px 16px rgba(11, 31, 102, 0.08)" } as const;
const THUMB_SHADOW = { boxShadow: "0px 2px 6px rgba(11, 31, 102, 0.22)" } as const;
const SHEET_RADIUS = 28;

// Shell placeholders: the PRD gives no limits for these fields, so they are NOT confirmed.
const VENUE_MAX = 100;
const ADDRESS_MAX = 200;
const INSTRUCTIONS_MAX = 500;
const PLATFORM_MAX = 50;
const LINK_MAX = 300;

type IoniconName = ComponentProps<typeof Ionicons>["name"];

export type LocationType = "physical" | "online" | "none";

export type LocationValue = {
  type: LocationType;
  venue: string;
  address: string;
  instructions: string;
  platform: string;
  link: string;
};

export const DEFAULT_LOCATION: LocationValue = {
  type: "none",
  venue: "",
  address: "",
  instructions: "",
  platform: "",
  link: "",
};

// The line the Location row shows after the sheet is confirmed.
export function formatLocation(value: LocationValue): string {
  if (value.type === "physical") {
    const venue = value.venue.trim();
    const address = value.address.trim();
    return venue !== "" ? venue : address !== "" ? address : "Physical";
  }
  if (value.type === "online") {
    const platform = value.platform.trim();
    return platform !== "" ? "Online, " + platform : "Online";
  }
  return "Not specified";
}

// An empty link is fine (every field is optional). A typed link must start with https://.
function isValidLink(link: string): boolean {
  const trimmed = link.trim();
  if (trimmed === "") return true;
  return /^https:\/\/[^\s/]+\.[^\s/]+\S*$/i.test(trimmed);
}

// One segment of the type switch. The selected segment is a raised, coloured blue thumb with white
// text; the others are plain navy text on the pale track (owner choice, 9 Dec 2026).
function TypeSegment({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: IoniconName;
  selected: boolean;
  onPress: () => void;
}) {
  const content = (
    <View className="min-h-[44px] flex-row items-center justify-center gap-1.5 px-2">
      <Ionicons name={icon} size={16} color={selected ? "#FFFFFF" : NAVY} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        className="font-body-medium text-sm"
        style={{ color: selected ? "#FFFFFF" : NAVY }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ flex: 1 }}
    >
      <View style={[{ borderRadius: 11 }, selected ? THUMB_SHADOW : null]}>
        <View style={{ borderRadius: 11, overflow: "hidden" }}>
          {selected ? (
            <LinearGradient colors={[NAVY, "#2F5FE0"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              {content}
            </LinearGradient>
          ) : (
            content
          )}
        </View>
      </View>
    </Pressable>
  );
}

// A field with its icon on the left, the label above a pale box with a visible border.
function SheetField({
  icon,
  label,
  value,
  onChangeText,
  max,
  placeholder,
  multiline = false,
  link = false,
  error,
  onBlur,
}: {
  icon: IoniconName;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  max: number;
  placeholder: string;
  multiline?: boolean;
  link?: boolean;
  error?: string | null;
  onBlur?: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  return (
    <View className="flex-row gap-3">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="mt-0.5 w-6 items-center"
      >
        <Ionicons name={icon} size={22} color={NAVY} />
      </View>
      <View className="flex-1">
        <Text className="mb-1.5 font-body-medium text-sm text-ink">{label}</Text>
        <View
          style={{
            backgroundColor: FIELD_FILL,
            borderRadius: 16,
            borderWidth: focused || hasError ? 2 : 1,
            borderColor: hasError ? ERROR : focused ? PRIMARY : FIELD_BORDER,
          }}
        >
          <TextInput
            accessibilityLabel={label}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              onBlur?.();
            }}
            maxLength={max}
            placeholder={placeholder}
            placeholderTextColor={GRAY}
            multiline={multiline}
            textAlignVertical={multiline ? "top" : "center"}
            autoCapitalize={link ? "none" : multiline ? "sentences" : "words"}
            autoCorrect={!link}
            keyboardType={link ? "url" : "default"}
            className={
              multiline
                ? "min-h-[84px] px-3.5 py-3 font-body text-base text-ink"
                : "h-12 px-3.5 py-0 font-body text-base text-ink"
            }
          />
        </View>
        {error ? (
          <View className="mt-1.5 flex-row items-start gap-1.5">
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={ERROR}
              style={{ marginTop: 2 }}
            />
            <Text className="flex-1 font-body text-sm text-error">{error}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// Screen 03 of Phase 5: Location, as a modal bottom sheet over Create Cubemeet (owner decisions,
// 9 Dec 2026, session 45). A plain header (title and close circle), a segmented type switch, the
// fields of the chosen type, and one confirm button. Every field is optional. The sheet keeps
// what was typed when it is closed; only "Confirm location" hands the value to the Location row.
// Shell: local state only, NO database.
export function LocationSheet({
  visible,
  initial,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: LocationValue;
  onClose: () => void;
  onConfirm: (value: LocationValue) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [value, setValue] = useState<LocationValue>(initial);
  const [linkTouched, setLinkTouched] = useState(false);

  function set(patch: Partial<LocationValue>) {
    setValue((previous) => ({ ...previous, ...patch }));
  }

  const linkError =
    value.type === "online" && linkTouched && !isValidLink(value.link)
      ? "Enter a valid link starting with https://"
      : null;

  function confirm() {
    if (value.type === "online" && !isValidLink(value.link)) {
      setLinkTouched(true);
      return;
    }
    onConfirm(value);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close location"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior="padding"
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-3">
              <Text
                accessibilityRole="header"
                className="font-heading-extrabold text-[22px] text-ink"
              >
                Location
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </Pressable>
            </View>

            <View className="px-4">
              <View
                accessibilityRole="tablist"
                style={{
                  backgroundColor: TRACK_FILL,
                  borderRadius: 14,
                  padding: 3,
                  flexDirection: "row",
                  gap: 2,
                }}
              >
                <TypeSegment
                  label="Physical"
                  icon="location-outline"
                  selected={value.type === "physical"}
                  onPress={() => set({ type: "physical" })}
                />
                <TypeSegment
                  label="Online"
                  icon="desktop-outline"
                  selected={value.type === "online"}
                  onPress={() => set({ type: "online" })}
                />
                <TypeSegment
                  label="Not specified"
                  icon="ban-outline"
                  selected={value.type === "none"}
                  onPress={() => set({ type: "none" })}
                />
              </View>
              <Text className="mx-1.5 mt-2.5 font-body text-sm text-gray-600">
                All fields are optional.
              </Text>
            </View>

            <ScrollView
              style={{ maxHeight: height * 0.5 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {value.type === "physical" ? (
                <View style={CARD_SHADOW} className="gap-4 rounded-[22px] bg-card p-4">
                  <SheetField
                    icon="business-outline"
                    label="Venue name"
                    value={value.venue}
                    onChangeText={(venue) => set({ venue })}
                    max={VENUE_MAX}
                    placeholder="Antipolo Community Hall"
                  />
                  <SheetField
                    icon="location-outline"
                    label="Address"
                    value={value.address}
                    onChangeText={(address) => set({ address })}
                    max={ADDRESS_MAX}
                    placeholder="Street, city, province"
                  />
                  <SheetField
                    icon="information-circle-outline"
                    label="Finding instructions"
                    value={value.instructions}
                    onChangeText={(instructions) => set({ instructions })}
                    max={INSTRUCTIONS_MAX}
                    placeholder="Floor, entrance or parking notes"
                    multiline
                  />
                </View>
              ) : null}

              {value.type === "online" ? (
                <View style={CARD_SHADOW} className="gap-4 rounded-[22px] bg-card p-4">
                  <SheetField
                    icon="desktop-outline"
                    label="Platform"
                    value={value.platform}
                    onChangeText={(platform) => set({ platform })}
                    max={PLATFORM_MAX}
                    placeholder="Zoom, Google Meet or Discord"
                  />
                  <SheetField
                    icon="link-outline"
                    label="Meeting link"
                    value={value.link}
                    onChangeText={(link) => {
                      set({ link });
                      setLinkTouched(false);
                    }}
                    onBlur={() => setLinkTouched(true)}
                    max={LINK_MAX}
                    placeholder="https://"
                    link
                    error={linkError}
                  />
                  <View
                    style={{ backgroundColor: CALLOUT_FILL }}
                    className="flex-row items-start gap-2.5 rounded-2xl p-3"
                  >
                    <Ionicons name="information-circle-outline" size={20} color={NAVY} />
                    <Text className="flex-1 font-body text-sm" style={{ color: NAVY }}>
                      Make sure the link is open to everyone who registers.
                    </Text>
                  </View>
                </View>
              ) : null}

              {value.type === "none" ? (
                <View style={CARD_SHADOW} className="items-center rounded-[22px] bg-card px-4 py-6">
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10"
                  >
                    <MaterialCommunityIcons
                      name="map-marker-question-outline"
                      size={30}
                      color={NAVY}
                    />
                  </View>
                  <Text className="mt-3 font-heading-extrabold text-lg" style={{ color: INK_BLUE }}>
                    Location not set
                  </Text>
                  <Text className="mt-1 text-center font-body text-sm text-gray-600">
                    {"You can add it later. People will see that it isn\u2019t set."}
                  </Text>
                </View>
              ) : null}
            </ScrollView>

            <View className="px-4 pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm location"
                onPress={confirm}
                style={{ borderRadius: 999, overflow: "hidden" }}
                className="active:opacity-90"
              >
                <LinearGradient
                  colors={[NAVY, "#2F5FE0"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ minHeight: 52, alignItems: "center", justifyContent: "center" }}
                >
                  <Text className="font-body-medium text-base" style={{ color: "#FFFFFF" }}>
                    Confirm location
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
