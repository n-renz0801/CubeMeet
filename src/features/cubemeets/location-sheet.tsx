import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/theme/colors";

const TRACK_FILL = "#E3EAFB";

const VENUE_MAX = 100;
const ADDRESS_MAX = 200;
const INSTRUCTIONS_MAX = 500;
const PLATFORM_MAX = 50;
const LINK_MAX = 300;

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

// One segment of the type switch, text only. The selected segment is a coloured blue thumb with
// white text; the others are plain navy text on the pale track (owner choice, 9 Dec 2026). No
// shadow: the Android box shadow drew a square halo around the rounded thumb.
function TypeSegment({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const content = (
    <View className="min-h-[44px] items-center justify-center px-2">
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        className="font-body-medium text-sm"
        style={{ color: selected ? colors.onPrimary : colors.navy }}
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
      style={{ flex: 1, borderRadius: 9, overflow: "hidden" }}
    >
      {selected ? (
        <LinearGradient
          colors={[colors.navy, "#2F5FE0"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  );
}

// Where a Cubemeet happens: a place, online, or not specified. Every field is optional. The sheet
// keeps what was typed when it is closed; only "Confirm location" hands the value back.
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
    <Sheet
      visible={visible}
      title="Location"
      onClose={onClose}
      header={
        <View
          accessibilityRole="tablist"
          style={{
            backgroundColor: TRACK_FILL,
            borderRadius: 12,
            padding: 3,
            flexDirection: "row",
            gap: 2,
          }}
        >
          <TypeSegment
            label="In person"
            selected={value.type === "physical"}
            onPress={() => set({ type: "physical" })}
          />
          <TypeSegment
            label="Online"
            selected={value.type === "online"}
            onPress={() => set({ type: "online" })}
          />
          <TypeSegment
            label="Not specified"
            selected={value.type === "none"}
            onPress={() => set({ type: "none" })}
          />
        </View>
      }
      footer={<Button label="Confirm location" large onPress={confirm} />}
    >
      {value.type === "physical" ? (
        <Card padded>
          <View className="gap-4">
            <TextField
              label="Venue name (optional)"
              value={value.venue}
              onChangeText={(venue) => set({ venue })}
              maxLength={VENUE_MAX}
              autoCapitalize="words"
            />
            <TextField
              label="Address (optional)"
              value={value.address}
              onChangeText={(address) => set({ address })}
              maxLength={ADDRESS_MAX}
              autoCapitalize="words"
            />
            <TextField
              label="Finding instructions (optional)"
              value={value.instructions}
              onChangeText={(instructions) => set({ instructions })}
              maxLength={INSTRUCTIONS_MAX}
              hint="For example the floor, the entrance or parking."
              multiline
            />
          </View>
        </Card>
      ) : null}
      {value.type === "online" ? (
        <Card padded>
          <View className="gap-4">
            <TextField
              label="Platform (optional)"
              value={value.platform}
              onChangeText={(platform) => set({ platform })}
              maxLength={PLATFORM_MAX}
              hint="For example Zoom, Google Meet or Discord."
              autoCapitalize="words"
            />
            <TextField
              label="Meeting link (optional)"
              value={value.link}
              onChangeText={(link) => {
                set({ link });
                setLinkTouched(false);
              }}
              onBlur={() => setLinkTouched(true)}
              maxLength={LINK_MAX}
              placeholder="https://"
              placeholderTextColor={colors.muted}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              error={linkError}
              hint="Make sure the link is open to everyone who registers."
            />
          </View>
        </Card>
      ) : null}
      {value.type === "none" ? (
        <Text className="px-1 py-2 font-body text-base leading-6 text-gray-600">
          {"You can add it later. People will see that it isn\u2019t set."}
        </Text>
      ) : null}
    </Sheet>
  );
}
