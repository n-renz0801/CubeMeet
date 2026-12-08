import { LinearGradient } from "expo-linear-gradient";
import { Text, View } from "react-native";

import type { MembershipType } from "./communities-api";
import { emblemGrid } from "./emblem-grid";

// Sizes from "Phase 3 screens design, finished" (the emblem is 68 px with a 4 px ring on every
// community screen, approved 8 Dec 2026). The emblem straddles the band edge half and half.
export const BAND_HEIGHT = 76;
export const EMBLEM_SIZE = 68;
export const COVER_HEIGHT = BAND_HEIGHT + EMBLEM_SIZE / 2;
const PILL_HEIGHT = 32;

// Gradient stops (135 degrees). Same for every community. Palette blues only.
const BAND_START = "#1B3FB8";
const BAND_END = "#4B78FF";

type CommunityCoverProps = {
  name: string;
  membershipType: MembershipType;
};

// The top of a community card: the blue band, a white pill that says Open or Approval, and the
// generated emblem. Put it first inside a white, rounded, overflow-hidden container with a 16 px
// side padding; the emblem sits at 16 px from the left so it lines up with the text below.
// The cover is decoration plus a label that the screen reads out elsewhere, so the screen
// decides what screen readers hear.
export function CommunityCover({ name, membershipType }: CommunityCoverProps) {
  const cells = emblemGrid(name);
  const open = membershipType === "open";

  return (
    <View style={{ height: COVER_HEIGHT }}>
      <LinearGradient
        colors={[BAND_START, BAND_END]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ height: BAND_HEIGHT }}
      />
      <View
        className="absolute right-3 items-center justify-center rounded-full bg-card px-3"
        style={{ height: PILL_HEIGHT, top: (BAND_HEIGHT - PILL_HEIGHT) / 2 }}
      >
        <Text
          className={
            open
              ? "font-body-semibold text-sm text-success"
              : "font-body-semibold text-sm text-gray-600"
          }
        >
          {open ? "Open" : "Approval"}
        </Text>
      </View>
      <View
        className="absolute left-4 rounded-[20px] bg-card p-1"
        style={{ top: BAND_HEIGHT - EMBLEM_SIZE / 2, width: EMBLEM_SIZE, height: EMBLEM_SIZE }}
      >
        {/* The white gaps between the squares are the container's own background. */}
        <View className="flex-1 gap-0.5 overflow-hidden rounded-2xl bg-card">
          {[0, 1, 2].map((row) => (
            <View key={row} className="flex-1 flex-row gap-0.5">
              {cells.slice(row * 3, row * 3 + 3).map((color, column) => (
                <View key={column} className="flex-1" style={{ backgroundColor: color }} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
