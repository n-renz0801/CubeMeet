import { useState } from "react";
import { type LayoutChangeEvent, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";

// Competitive: times count for personal and community records. Casual: they don't. It is chosen before
// the start and can't change after it.
export type CubemeetKind = "competitive" | "casual";

type KindWords = {
  icon: IconName;
  word: string;
  // On its tile and in the details.
  line: string;
  // In the question before the start.
  atStart: string;
};

export const KINDS: Record<CubemeetKind, KindWords> = {
  competitive: {
    icon: "podium",
    word: "Competitive",
    line: "Times count for records.",
    atStart: "Times will count for records. This can\u2019t change after the start.",
  },
  casual: {
    icon: "cup",
    word: "Casual",
    line: "Just for fun, no records.",
    atStart: "No records from this one. This can\u2019t change after the start.",
  },
};

export function toKind(value: string): CubemeetKind {
  return value === "casual" ? "casual" : "competitive";
}

// One label. On the stage it stands like the other lines there; in a row it is smaller and blue.
function Label({ icon, word, on }: { icon: IconName; word: string; on: "stage" | "row" }) {
  const stage = on === "stage";
  return (
    <View className={"flex-row items-center " + (stage ? "gap-2" : "gap-[5px]")}>
      <Icon name={icon} size={18} color={stage ? colors.onPrimary : colors.primary} />
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={stage ? undefined : 1.2}
        className={stage ? "type-label-control text-on-primary" : "type-label-caption text-primary"}
      >
        {word}
      </Text>
    </View>
  );
}

// Private: only people with the link, or everyone in its private community. The lock means nothing else.
export function PrivateLabel({ on = "stage" }: { on?: "stage" | "row" }) {
  return <Label icon="lock" word="Private" on={on} />;
}

// The labels of a Cubemeet on the stage: its kind, and that it is private.
export function MeetLabels({
  kind,
  isPrivate = false,
}: {
  kind: CubemeetKind;
  isPrivate?: boolean;
}) {
  const { icon, word } = KINDS[kind];
  return (
    <View className="flex-row flex-wrap items-center gap-x-[18px] gap-y-1">
      <Label icon={icon} word={word} on="stage" />
      {isPrivate ? <PrivateLabel /> : null}
    </View>
  );
}

const ICON = 18;
const GAP = 9;
// "+12"
const MORE = 24;

// The last line of a row: the kind, a lock when it is private, then as many event icons as fit, then how
// many more there are.
export function LabelsAndEvents({
  kind,
  isPrivate,
  codes,
}: {
  kind: CubemeetKind;
  isPrivate: boolean;
  codes: string[];
}) {
  const { icon, word } = KINDS[kind];
  // The room beside the labels, known once the row is laid out.
  const [room, setRoom] = useState(0);
  const fit = (width: number) => Math.max(0, Math.floor((width + GAP) / (ICON + GAP)));
  const most = codes.length <= fit(room) ? codes.length : fit(room - MORE - GAP);
  const shown = codes.slice(0, most);
  const more = codes.length - shown.length;

  function measure({ nativeEvent }: LayoutChangeEvent) {
    setRoom(nativeEvent.layout.width);
  }

  return (
    <View className="flex-row items-center gap-[9px] pt-1.5">
      <Label icon={icon} word={word} on="row" />
      {isPrivate ? <Icon name="lock" size={ICON} color={colors.primary} /> : null}
      <View onLayout={measure} className="flex-1 flex-row items-center gap-[9px]">
        {shown.map((code) => (
          <EventIcon key={code} code={code} size={ICON} color={colors.primary} hidden />
        ))}
        {room > 0 && more > 0 ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className="type-label-caption text-muted"
          >
            {"+" + more}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
