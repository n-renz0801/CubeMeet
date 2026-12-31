import { Image } from "expo-image";
import { router } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/components/ui/icon";
import { LogoMark } from "@/components/ui/logo-mark";
import { Title } from "@/components/ui/title";
import { TABULAR } from "@/theme/tabular";
import { colors } from "@/theme/colors";

import type { CubemeetRecord } from "../cubemeets-api";
import { MeetLabels, type CubemeetKind } from "../kind";
import { formatLocation, type LocationValue } from "../location-sheet";
import { lastDay, shortWhen } from "../when-text";

const CUBE = require("@/../assets/images/cube.png");

const LOCK_SHADOW = {
  boxShadow: "0px 1px 2px rgba(10, 26, 92, 0.1), 0px 14px 34px rgba(10, 26, 92, 0.24)",
};

// How much further to the right the cubes stand on a small phone, and on a very small one.
function aside(width: number) {
  return Math.min(24, Math.max(0, 390 - width)) + Math.max(0, 360 - width);
}

// The cube right of the name. On a phone it runs a little off the edge of the stage, on a small one
// a little more, to stay clear of the name. `small`: on Manage, where the sheet covers its foot.
export function StageCube({
  top,
  small = false,
  locked = false,
}: {
  top: number;
  small?: boolean;
  // With a lock on it: this person can't open it.
  locked?: boolean;
}) {
  const { width } = useWindowDimensions();
  const size = small ? 176 : 208;
  return (
    <>
      <Image
        source={CUBE}
        contentFit="contain"
        style={{
          position: "absolute",
          right: (small ? -8 : -34) - aside(width),
          top: top + (small ? 38 : 26),
          width: size,
          height: size,
        }}
      />
      {locked ? (
        <View
          className="absolute h-16 w-16 items-center justify-center rounded-full bg-card"
          style={[{ right: Math.max(16, 48 - aside(width)), top: top + 102 }, LOCK_SHADOW]}
        >
          <Icon name="lock" size={32} color={colors.primary} />
        </View>
      ) : null}
    </>
  );
}

// The cube beside the title of a tab. `right` is how far it stands from the edge (less than 0: past it),
// `drop` how far below the top of the toolbar.
export function TabCube({ size, right, drop }: { size: number; right: number; drop: number }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <Image
      source={CUBE}
      contentFit="contain"
      style={{
        position: "absolute",
        right: right - aside(width),
        top: Math.max(insets.top + 4, 16) + drop,
        width: size,
        height: size,
      }}
    />
  );
}

// The mark and the name at the left of a tab's toolbar.
export function Brand() {
  return (
    <View className="-ml-[7px] flex-row items-center gap-1">
      <LogoMark size={42} on="blue" />
      <Text maxFontSizeMultiplier={1.2} className="type-brand-wordmark text-on-primary">
        CubeMeet
      </Text>
    </View>
  );
}

// At the right of the stage for someone without an account.
export function LogInPill() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/login")}
      className="h-[46px] items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/15 px-5 active:bg-on-primary/30"
    >
      <Text maxFontSizeMultiplier={1.3} className="type-label-control text-on-primary">
        Log in
      </Text>
    </Pressable>
  );
}

// The glass pill at the right of the stage, for two or three PillButtons.
export function GlassPill({ children }: { children: ReactNode }) {
  return (
    <View className="h-[46px] flex-row items-center rounded-full border border-on-primary/20 bg-on-primary/15 px-[3px]">
      {children}
    </View>
  );
}

export function PillButton({
  icon,
  size,
  label,
  onPress,
  children,
}: {
  icon: IconName;
  size: number;
  // Spoken: the pill has icons only.
  label: string;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={
        "h-11 min-w-[46px] flex-row items-center justify-center gap-1.5 rounded-full active:bg-on-primary/20" +
        (children ? " pl-3 pr-2.5" : "")
      }
    >
      <Icon name={icon} size={size} color={colors.onPrimary} />
      {children}
    </Pressable>
  );
}

// The pill of a Cubemeet: how many people joined, the details, and for organizers
// everything they can change.
export function HeaderPill({
  people,
  onPeople,
  onDetails,
  onManage,
}: {
  people: number | null;
  onPeople: () => void;
  onDetails: () => void;
  onManage?: () => void;
}) {
  return (
    <GlassPill>
      <PillButton
        icon="people"
        size={25}
        label={people === null ? "People" : "People, " + people}
        onPress={onPeople}
      >
        {people === null ? null : (
          <Text
            maxFontSizeMultiplier={1.3}
            style={TABULAR}
            className="type-label-control text-on-primary"
          >
            {people}
          </Text>
        )}
      </PillButton>
      <PillButton icon="info" size={22} label="Details" onPress={onDetails} />
      {onManage ? <PillButton icon="gear" size={25} label="Manage" onPress={onManage} /> : null}
    </GlassPill>
  );
}

// "Live in Quezon City".
export function liveLine(location: LocationValue): string {
  if (location.type === "online") return "Live online";
  if (location.type !== "physical") return "Live";
  const venue = location.venue.trim();
  const address = location.address.trim();
  if (venue !== "") return "Live at " + venue;
  return address === "" ? "Live" : "Live in " + address;
}

// The longer the longest word, the smaller the letters: beside the cube there is room for about nine large
// ones, and a word that does not fit would break in the middle. A long name is smaller too.
function nameKind(name: string): ComponentProps<typeof Title>["kind"] {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  if (longest > 11) return "intro-small";
  if (longest > 10) return "intro";
  return longest > 9 || name.length > 34 ? "stage-small" : "stage";
}

export function MeetName({ name }: { name: string }) {
  return (
    <View className="max-w-[230px]">
      <Title
        kind={nameKind(name)}
        numberOfLines={4}
        maxFontSizeMultiplier={1.15}
        className="text-on-primary"
      >
        {name}
      </Title>
    </View>
  );
}

// Who asks something of this person.
function StageLine({ text }: { text?: string }) {
  return text ? <Text className="type-body-small max-w-[230px] text-on-stage">{text}</Text> : null;
}

// The name of the Cubemeet, beside the cube, its kind, and where it is live.
export function LiveTitle({
  name,
  kind,
  isPrivate,
  location,
  line,
}: {
  name: string;
  kind: CubemeetKind;
  isPrivate?: boolean;
  location: LocationValue;
  line?: string;
}) {
  return (
    <View className="gap-3 px-5 pt-[26px]">
      <MeetName name={name} />
      <MeetLabels kind={kind} isPrivate={isPrivate} />
      <View className="max-w-[250px] flex-row items-center gap-2">
        <View className="h-2.5 w-2.5 rounded-[3px] bg-live" />
        <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
          {liveLine(location)}
        </Text>
      </View>
      <StageLine text={line} />
    </View>
  );
}

// "Estancia Mall, Pasig", or null without a place.
export function placeLine(location: LocationValue): string | null {
  if (location.type === "none") return null;
  const parts = [location.venue.trim(), location.address.trim()].filter(Boolean);
  if (location.type === "physical" && parts.length > 0) return parts.join(", ");
  return formatLocation(location);
}

// Before the start and after the end: the name, the kind, when and where. A tap on the last two opens the details,
// when there are any (not without an account).
export function MeetTitle({
  name,
  cubemeet,
  tight = false,
  line,
  onDetails,
}: {
  name: string;
  cubemeet: Pick<CubemeetRecord, "kind" | "dates" | "location" | "status"> & {
    isPrivate?: boolean;
  };
  // Something else follows on the stage.
  tight?: boolean;
  line?: string;
  onDetails?: () => void;
}) {
  const { kind, dates, location, status } = cubemeet;
  const day = lastDay(dates);
  const lines: { icon: IconName; text: string | null }[] = [
    status === "concluded"
      ? { icon: "check", text: day ? "Finished " + day : "Finished" }
      : { icon: "meets", text: shortWhen(dates, location) },
    {
      icon: location.type === "online" ? "link" : "pin",
      text: placeLine(location),
    },
  ];
  const shown = lines.filter((line) => line.text !== null);
  const drawn = shown.map((line) => (
    <View key={line.icon} className="flex-row items-center gap-2">
      <Icon name={line.icon} size={18} color={colors.onPrimary} />
      <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
        {line.text}
      </Text>
    </View>
  ));
  return (
    <View className={"gap-3 px-5 pt-[26px]" + (tight ? "" : " pb-7")}>
      <MeetName name={name} />
      <MeetLabels kind={kind} isPrivate={cubemeet.isPrivate} />
      {shown.length === 0 ? null : onDetails ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown.map((line) => line.text).join(", ")}
          accessibilityHint="Opens the details"
          onPress={onDetails}
          hitSlop={8}
          className="max-w-[250px] gap-3 self-start active:opacity-70"
        >
          {drawn}
        </Pressable>
      ) : (
        <View className="max-w-[250px] gap-3">{drawn}</View>
      )}
      <StageLine text={line} />
    </View>
  );
}
