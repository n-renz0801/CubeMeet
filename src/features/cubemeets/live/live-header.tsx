import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { Title } from "@/components/ui/title";
import { TABULAR } from "@/theme/tabular";
import { colors } from "@/theme/colors";

import type { LocationValue } from "../location-sheet";

const CUBE = require("@/../assets/images/cube.png");
const CUBE_SIZE = 208;

// The cube right of the name. On a phone it runs a little off the edge of the stage, on a small one
// a little more, to stay clear of the name.
export function StageCube({ top }: { top: number }) {
  const { width } = useWindowDimensions();
  return (
    <Image
      source={CUBE}
      contentFit="contain"
      style={{
        position: "absolute",
        right: -34 - Math.min(24, Math.max(0, 390 - width)),
        top: top + 26,
        width: CUBE_SIZE,
        height: CUBE_SIZE,
      }}
    />
  );
}

function PillButton({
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

// The glass pill at the right of the stage: how many people joined, the details, and for organizers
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
    <View className="h-[46px] flex-row items-center rounded-full border border-on-primary/20 bg-on-primary/15 px-[3px]">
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
    </View>
  );
}

function liveLine(location: LocationValue): string {
  if (location.type === "online") return "Live online";
  if (location.type !== "physical") return "Live";
  const venue = location.venue.trim();
  const address = location.address.trim();
  if (venue !== "") return "Live at " + venue;
  return address === "" ? "Live" : "Live in " + address;
}

// The name of the Cubemeet, beside the cube, and where it is live.
export function LiveTitle({ name, location }: { name: string; location: LocationValue }) {
  return (
    <View className="gap-3 px-5 pt-[26px]">
      <View className="max-w-[250px]">
        <Title
          // A long name takes the smaller letters, so it stays next to the cube.
          kind={name.length > 34 ? "stage-small" : "stage"}
          numberOfLines={4}
          maxFontSizeMultiplier={1.15}
          className="text-on-primary"
        >
          {name}
        </Title>
      </View>
      <View className="max-w-[250px] flex-row items-center gap-2">
        <View className="h-2.5 w-2.5 rounded-[3px] bg-live" />
        <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
          {liveLine(location)}
        </Text>
      </View>
    </View>
  );
}
