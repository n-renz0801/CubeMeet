import { useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon, type IconName } from "@/components/ui/icon";
import { RoundButton } from "@/components/ui/round-button";
import { useThumb } from "@/components/ui/use-thumb";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { roundName, type Round } from "../rounds-api";

// Up to this many rounds all show their names.
const NAMES = 3;
// Up to this many fit without sliding.
const FIT = 5;

// The rounds of the open event, on the stage. A check is finished, a lock has to wait. From four
// rounds only the open one and the Final keep their names; from six the switch slides.
export function RoundsSwitch({
  rounds,
  selected,
  locked,
  onSelect,
  onEdit,
}: {
  // The rounds of one event.
  rounds: Round[];
  selected: string;
  locked: Set<string>;
  onSelect: (id: string) => void;
  // Organizers: the Rounds sheet.
  onEdit?: () => void;
}) {
  const { place, ready, style: thumb, measure } = useThumb(selected);
  const slider = useRef<ScrollView>(null);

  const left = place?.x;
  const moves = useRef(false);
  useEffect(() => {
    if (left === undefined) return;
    slider.current?.scrollTo({ x: Math.max(0, left - 60), animated: moves.current });
    moves.current = true;
  }, [left]);

  const short = rounds.length > NAMES;
  const slides = rounds.length > FIT;
  // Three equal parts would cut the longest name when the text is large or the phone very small.
  const { width: screen, fontScale } = useWindowDimensions();
  const even = !short && (rounds.length < NAMES || (screen >= 350 && fontScale <= 1.15));

  const segments = (
    <View className="flex-row" style={{ gap: short ? 1 : 0, flexGrow: 1 }}>
      <Animated.View
        pointerEvents="none"
        style={[{ borderRadius: 20, backgroundColor: colors.accent }, thumb]}
      />
      {rounds.map((round) => {
        const on = round.id === selected;
        const name = roundName(round, rounds);
        const named = !short || on || name === "Final";
        const lock = locked.has(round.id);
        const done = round.status === "completed";
        const icon: IconName | null = lock ? "lock" : done && named ? "check" : null;
        const tint = on ? colors.onPrimary : colors.tintLight;
        return (
          <Pressable
            key={round.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={
              name + (lock ? ", not open yet" : done ? ", finished" : on ? "" : ", open")
            }
            onPress={() => {
              if (!on) feel.tick();
              onSelect(round.id);
            }}
            hitSlop={{ top: 3, bottom: 3 }}
            onLayout={measure(round.id)}
            style={[
              even ? { flex: 1 } : { flexGrow: 1, flexShrink: short ? 0 : 1, minWidth: 44 },
              on && !ready && { backgroundColor: colors.accent },
            ]}
            className={
              "h-10 flex-row items-center justify-center gap-[5px] rounded-full " +
              (short ? "px-2.5" : "px-1")
            }
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              textBreakStrategy="simple"
              style={{ color: tint, paddingHorizontal: 1 }}
              className="type-label-control shrink"
            >
              {named ? name : String(round.number)}
            </Text>
            {icon ? <Icon name={icon} size={14} color={tint} /> : null}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View className="flex-row items-center gap-2 px-5 pb-[26px] pt-3.5">
      <View
        accessibilityRole="tablist"
        className="h-[46px] flex-1 overflow-hidden rounded-full p-[3px]"
      >
        <View
          className="absolute inset-0"
          style={{ backgroundColor: colors.stageDeep, opacity: 0.32 }}
        />
        {slides ? (
          <ScrollView
            ref={slider}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {segments}
          </ScrollView>
        ) : (
          segments
        )}
      </View>
      {onEdit ? (
        <RoundButton icon="pencil" kind="glass" label="Edit the rounds" onPress={onEdit} />
      ) : null}
    </View>
  );
}
